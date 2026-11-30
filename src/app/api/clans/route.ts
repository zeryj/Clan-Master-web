import { isAdminSession } from "@/lib/adminAuth";
import { supabase } from "@/lib/supabase";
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

  const { data: existing, error: listError } = await supabase.from("clans").select("id, tag");
  if (listError) {
    console.error("POST clans (list):", listError.message);
    return Response.json({ error: "Gagal membaca daftar clan." }, { status: 500 });
  }
  if ((existing ?? []).some((c) => normalizeTag(String(c.tag)) === clean)) {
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
  const { data, error } = await supabase
    .from("clans")
    .insert({ name: clan.name, tag: `#${clean}`, logo })
    .select("*")
    .single();

  if (error) {
    console.error("POST clans (insert):", error.message);
    return Response.json(
      { error: "Gagal menyimpan clan. Pastikan tabel clans mengizinkan insert." },
      { status: 500 },
    );
  }

  return Response.json({ success: true, clan: data }, { status: 201 });
}
