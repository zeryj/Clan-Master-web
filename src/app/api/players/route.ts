import { playersApi } from "@/service/endpoints";
import { normalizeTag } from "@/lib/type";
import { isAdminSession } from "@/lib/adminAuth";
import { getCache, setCache } from "@/lib/cache";

/** Lookup a player by tag. Clan membership is intentionally not checked:
 * CWL roster registration may include players currently outside the clan.
 */
export async function GET(req: Request) {
  if (!(await isAdminSession())) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const rawTag = searchParams.get("tag") ?? "";
  const tag = normalizeTag(rawTag).replace(/^#/, "");

  if (!/^[0-9A-Z]{3,15}$/.test(tag)) {
    return Response.json({ error: "Format player tag tidak valid." }, { status: 400 });
  }

  try {
    const cacheKey = `player-lookup:${tag}`;
    const cached = getCache<{
      tag: string;
      name: string;
      townHallLevel: number;
      expLevel: number;
      trophies: number;
      role: string;
    }>(cacheKey);
    if (cached) {
      return Response.json(cached, {
        headers: { "Cache-Control": "private, max-age=30" },
      });
    }

    const player = await playersApi.getPlayer(tag);
    const result = {
      tag: player.tag,
      name: player.name,
      townHallLevel: player.townHallLevel ?? 0,
      expLevel: player.expLevel ?? 0,
      trophies: player.trophies ?? 0,
      role: "member",
    };
    setCache(cacheKey, result, 60);
    return Response.json(result, {
      headers: { "Cache-Control": "private, max-age=30" },
    });
  } catch {
    return Response.json(
      { error: "Player tidak ditemukan. Periksa tag dan pastikan API dapat mengakses profilnya." },
      { status: 404 },
    );
  }
}
