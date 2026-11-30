import { isAdminSession } from "@/lib/adminAuth";
import { getCache, setCache } from "@/lib/cache";
import { normalizeTag } from "@/lib/type";
import { officialClansApi } from "@/service/endpoints";

/** Ambil sumber pemain dari clan yang sudah didaftarkan admin. */
export async function GET(req: Request) {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const rawTag = searchParams.get("clanTag") ?? "";
  const clanTag = normalizeTag(rawTag);
  if (!/^[0-9A-Z]{3,15}$/.test(clanTag)) {
    return Response.json({ error: "Clan Tag tidak valid." }, { status: 400 });
  }

  try {
    const cacheKey = `admin-clan-members:${clanTag}`;
    const cached = getCache<{ clan: { tag: string; name: string; members: number }; members: unknown[] }>(cacheKey);
    if (cached) {
      return Response.json(cached, {
        headers: { "Cache-Control": "private, max-age=30" },
      });
    }

    // getClan sudah menyertakan memberList dari sumber API yang sama;
    // satu request cukup untuk metadata clan dan daftar pemain.
    const clan = await officialClansApi.getClan(clanTag);
    const sourceMembers = clan.memberList ?? [];
    const members = sourceMembers.map((member) => ({
      tag: member.tag,
      name: member.name,
      townHallLevel: member.townHallLevel ?? 1,
      role: member.role ?? "member",
      expLevel: member.expLevel ?? 0,
      trophies: member.trophies ?? 0,
    }));

    const result = {
      clan: { tag: clan.tag, name: clan.name, members: sourceMembers.length },
      members,
    };
    setCache(cacheKey, result, 60);
    return Response.json(result, {
      headers: { "Cache-Control": "private, max-age=30" },
    });
  } catch (error) {
    console.error("GET clan members error:", error);
    return Response.json(
      { error: "Gagal memuat anggota clan dari API. Coba lagi atau tambahkan pemain melalui Player Tag." },
      { status: 502 },
    );
  }
}
