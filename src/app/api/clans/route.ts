import { isAdminSession } from "@/lib/adminAuth";
import { getSupabaseWriteClient } from "@/lib/supabaseAdmin";
import { normalizeTag } from "@/lib/type";
import { officialClansApi } from "@/service/endpoints";

/** Tambah clan baru ke daftar (khusus admin). Body: { tag }. Nama dan logo diambil dari API. */
export async function POST(req: Request) {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawTag = "";
  try {
    const body = await req.json();
    rawTag = typeof body?.tag === "string" ? body.tag : "";
  } catch {
    return Response.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const clean = normalizeTag(rawTag);
  if (!/^[0-9A-Z]{3,15}$/.test(clean)) {
    return Response.json({ error: "Format tag clan tidak valid." }, { status: 400 });
  }

  const writeDb = getSupabaseWriteClient();
  const { data: existing, error: listError } = await writeDb
    .from("clans")
    .select("id")
    .in("tag", [`#${clean}`, clean])
    .limit(1);
  if (listError) {
    console.error("POST clans (duplicate check):", listError.message);
    return Response.json({ error: "Gagal memeriksa daftar clan." }, { status: 500 });
  }
  if ((existing ?? []).length > 0) {
    return Response.json({ error: "Clan ini sudah ada di daftar." }, { status: 409 });
  }

  let clan: Awaited<ReturnType<typeof officialClansApi.getClan>>;
  try {
    clan = await officialClansApi.getClan(clean);
  } catch {
    return Response.json(
      { error: "Clan tidak ditemukan di API. Periksa kembali tag-nya." },
      { status: 404 },
    );
  }

  const logo = clan.badgeUrls?.large || clan.badgeUrls?.medium || clan.badgeUrls?.small || "";
  const { data, error } = await writeDb
    .from("clans")
    .insert({ name: clan.name, tag: `#${clean}`, logo })
    .select("*")
    .single();

  if (error) {
    console.error("POST clans (insert):", error.message);
    return Response.json(
      { error: "Gagal menyimpan clan ke Supabase. Pastikan SUPABASE_SERVICE_ROLE_KEY tersedia di server atau policy INSERT tabel clans mengizinkan admin." },
      { status: 500 },
    );
  }

  return Response.json({ success: true, clan: data }, { status: 201 });
}
