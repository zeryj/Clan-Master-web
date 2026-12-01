import { supabase } from "@/lib/supabase";
import { getSupabaseWriteClient } from "@/lib/supabaseAdmin";
import type { APIClanMember } from "@/lib/type";
import { isAdminSession } from "@/lib/adminAuth";
import { normalizeTag } from "@/lib/type";

function mapDbMemberToApi(
  row: any,
  rosterClan?: { name: string; tag: string } | null,
): Omit<APIClanMember, "leagueTier"> & { leagueTier?: APIClanMember["leagueTier"]; clanTag?: string } {
  return {
    tag: row.tag,
    name: row.name,
    townHallLevel: row.town_hall_level,
    role: row.role,
    expLevel: row.exp_level,
    trophies: row.trophies,
    // Identitas clan berasal dari relasi cwl_members.clan_id -> clans,
    // bukan dari data clan pemain di API Clash of Clans.
    clanName: rosterClan?.name ?? row.clan_name ?? "",
    clanTag: rosterClan?.tag ?? "",
  };
}

async function findClanByTag(clanTag: string, db = supabase) {
  const cleanTag = normalizeTag(clanTag).replace(/^#/, "");
  const { data: clan, error } = await db
    .from("clans")
    .select("id, name, tag")
    .in("tag", [`#${cleanTag}`, cleanTag])
    .maybeSingle();

  if (error || !clan) return null;
  return clan;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const clanTag = searchParams.get("clanTag");

    if (clanTag) {
      const clan = await findClanByTag(clanTag);
      if (!clan) {
        return Response.json([]);
      }

      const { data, error } = await supabase
        .from("cwl_members")
        .select("tag, name, town_hall_level, role, exp_level, trophies, clan_name, clan_id")
        .eq("clan_id", clan.id);

      if (error) throw error;

      return Response.json(
        (data ?? []).map((row) => mapDbMemberToApi(row, { name: clan.name, tag: clan.tag })),
      );
    }

    // Pencarian global mengembalikan clan tempat pemain didaftarkan di roster.
    // Jika q tersedia, pencarian dilakukan di Supabase dan hasil dibatasi.
    const rawQuery = searchParams.get("q") ?? "";
    const query = rawQuery.replace(/[^a-zA-Z0-9 #]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40);
    if (searchParams.has("q") && query.length < 2) {
      return Response.json([]);
    }
    let memberQuery = supabase.from("cwl_members").select("tag, name, town_hall_level, role, exp_level, trophies, clan_name, clan_id");
    if (query.length >= 2) {
      const tagQuery = query.replace(/^#/, "").trim();
      memberQuery = memberQuery
        .or(`name.ilike.%${query}%,tag.ilike.%${tagQuery}%`)
        .limit(30);
    }

    const [{ data: members, error: membersError }, { data: clans, error: clansError }] =
      await Promise.all([
        memberQuery,
        supabase.from("clans").select("id, name, tag"),
      ]);
    if (membersError) throw membersError;
    if (clansError) throw clansError;

    const clanById = new Map((clans ?? []).map((clan) => [String(clan.id), clan]));
    return Response.json(
      (members ?? []).map((row) =>
        mapDbMemberToApi(row, clanById.get(String(row.clan_id)) ?? null),
      ),
      { headers: { "Cache-Control": "private, max-age=15, stale-while-revalidate=30" } },
    );
  } catch (err) {
    console.error("GET CWL Error:", err);
    return Response.json({ error: "Gagal membaca data" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const contentLength = Number(req.headers.get("content-length") ?? 0);
    if (contentLength > 64_000) {
      return Response.json({ error: "Payload terlalu besar." }, { status: 413 });
    }
    const body = await req.json();
    const writeDb = getSupabaseWriteClient();

    let clanTag: string | undefined;
    let incoming: unknown[] = [];

    if (Array.isArray(body)) {
      incoming = body;
    } else if (body && Array.isArray(body.members)) {
      clanTag = typeof body.clanTag === "string" ? body.clanTag : undefined;
      incoming = body.members;
    } else {
      return Response.json({ error: "Payload tidak valid" }, { status: 400 });
    }

    if (incoming.length === 0 || incoming.length > 50) {
      return Response.json({ error: "Pilih antara 1 sampai 50 pemain." }, { status: 400 });
    }

    const normalizedMembers = incoming.map((item) => {
      const member = item && typeof item === "object" ? item as Record<string, unknown> : {};
      const tag = normalizeTag(typeof member.tag === "string" ? member.tag : "").replace(/^#/, "");
      const name = typeof member.name === "string" ? member.name.trim().slice(0, 40) : "";
      const th = Number(member.townHallLevel);
      if (!/^[0-9A-Z]{3,15}$/.test(tag) || !name || !Number.isInteger(th) || th < 1 || th > 18) {
        throw new Error("Data pemain tidak valid. Periksa Player Tag, nama, dan Town Hall.");
      }
      return {
        tag,
        name,
        townHallLevel: th,
        role: typeof member.role === "string" && ["member", "admin", "coLeader", "leader"].includes(member.role)
          ? member.role
          : "member",
        expLevel: Number.isFinite(Number(member.expLevel)) ? Math.max(0, Math.min(10_000, Math.trunc(Number(member.expLevel)))) : 0,
        trophies: Number.isFinite(Number(member.trophies)) ? Math.max(0, Math.min(100_000, Math.trunc(Number(member.trophies)))) : 0,
      };
    });
    const uniqueMembers = [...new Map(normalizedMembers.map((member) => [member.tag, member])).values()];

    let targetClan: { id: number; name: string; tag: string } | null = null;

    if (clanTag) {
      targetClan = await findClanByTag(clanTag, writeDb);
    } else {
      const { data: firstClans } = await writeDb
        .from("clans")
        .select("id, name, tag")
        .order("id", { ascending: true })
        .limit(1);

      targetClan = firstClans?.[0] ?? null;
    }

    if (!targetClan) {
      return Response.json({ error: "Clan tidak ditemukan" }, { status: 404 });
    }

    const submittedTags = uniqueMembers.map((member) => member.tag);
    const { data: existingRows, error: fetchError } = await writeDb
      .from("cwl_members")
      .select("tag")
      .eq("clan_id", targetClan.id)
      .in("tag", submittedTags);

    if (fetchError) throw fetchError;

    const existingTags = new Set((existingRows ?? []).map((m) => normalizeTag(m.tag).replace(/^#/, "")));
    const newMembers = uniqueMembers.filter((m) => !existingTags.has(m.tag));

    if (newMembers.length > 0) {
      const rowsToInsert = newMembers.map((m) => ({
        tag: m.tag,
        clan_id: targetClan!.id,
        name: m.name,
        town_hall_level: m.townHallLevel,
        role: m.role,
        exp_level: m.expLevel,
        trophies: m.trophies,
        clan_name: targetClan!.name,
      }));

      const { error: insertError } = await writeDb
        .from("cwl_members")
        .insert(rowsToInsert);

      if (insertError) throw insertError;
    }

    const { data: updatedRows } = await writeDb
      .from("cwl_members")
      .select("tag, name, town_hall_level, role, exp_level, trophies, clan_name, clan_id")
      .eq("clan_id", targetClan.id);

    const formattedMembers = (updatedRows ?? []).map(mapDbMemberToApi);

    return Response.json({
      success: true,
      added: newMembers.length,
      total: formattedMembers.length,
      members: formattedMembers,
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("Data pemain tidak valid")) {
      return Response.json({ error: err.message }, { status: 400 });
    }
    console.error("POST CWL Error:", err);
    return Response.json({ error: "Gagal menyimpan data" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const rawTag = typeof body?.tag === "string" ? body.tag : "";
    const normalizedMemberTag = normalizeTag(rawTag).replace(/^#/, "");
    if (!/^[0-9A-Z]{3,15}$/.test(normalizedMemberTag)) {
      return Response.json({ error: "Tag member tidak valid" }, { status: 400 });
    }

    const writeDb = getSupabaseWriteClient();
    let query = writeDb
      .from("cwl_members")
      .delete()
      .eq("tag", normalizedMemberTag);

    if (typeof body?.clanTag === "string" && body.clanTag.trim()) {
      const clan = await findClanByTag(body.clanTag, writeDb);
      if (!clan) {
        return Response.json({ error: "Clan tidak ditemukan." }, { status: 404 });
      }
      query = query.eq("clan_id", clan.id);
    }

    const { data, error } = await query.select("tag");
    if (error) throw error;

    return Response.json({
      success: true,
      removed: data?.length ?? 0,
    });
  } catch (err) {
    console.error("DELETE CWL Error:", err);
    return Response.json({ error: "Gagal menghapus data" }, { status: 500 });
  }
}
