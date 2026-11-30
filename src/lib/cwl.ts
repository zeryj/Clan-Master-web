import { getCache, setCache } from "@/lib/cache";
import { buildCwlSummary } from "@/lib/cwlBuild";
import { CWL_DAYS, type CwlSummary } from "@/lib/cwlTypes";
import type { APIClanWar } from "@/lib/type";
import { clanWarLeaguesApi, officialClansApi } from "@/service/endpoints";

const CACHE_TTL_SECONDS = 120;

/**
 * Ambil group CWL sebuah clan beserta semua war Day 1-7.
 * Mengembalikan null jika clan tidak sedang berada di group CWL.
 * Hasil di-cache beberapa menit agar halaman tidak menembak puluhan request tiap dibuka.
 */
export async function getCwlSummary(clanTag: string): Promise<CwlSummary | null> {
  const cacheKey = `cwl-summary:${clanTag.trim().replace(/^#/, "").toUpperCase()}`;
  const cached = getCache<{ summary: CwlSummary | null }>(cacheKey);
  if (cached) return cached.summary;

  const group = await officialClansApi.getWarLeagueGroup(clanTag);
  if (!group) {
    setCache(cacheKey, { summary: null }, CACHE_TTL_SECONDS);
    return null;
  }

  const wars: { round: number; war: APIClanWar }[] = [];
  await Promise.all(
    (group.rounds ?? []).slice(0, CWL_DAYS).flatMap((r, round) =>
      (r.warTags ?? [])
        .filter((tag) => tag && tag !== "#0")
        .map(async (tag) => {
          try {
            wars.push({ round, war: await clanWarLeaguesApi.getWar(tag) });
          } catch {
            // War yang gagal dimuat dilewati; hari tersebut tampil sebagai belum tersedia.
          }
        }),
    ),
  );

  const summary = buildCwlSummary(clanTag, group, wars);
  setCache(cacheKey, { summary }, CACHE_TTL_SECONDS);
  return summary;
}
