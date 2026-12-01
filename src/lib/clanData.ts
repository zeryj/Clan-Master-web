import { cache } from "react";
import { supabase } from "@/lib/supabase";
import type {
  APICapitalRaidSeason,
  APIClan,
  APIClanWar,
} from "@/lib/type";
import { clansApi, officialClansApi } from "@/service/endpoints";

/** Baris tabel `clans` di Supabase. */
export interface ClanConfig {
  id: number;
  tag: string;
  logo: string;
  name: string;
}

export interface ClanBundle {
  cfg: ClanConfig;
  clan?: APIClan;
  war?: APIClanWar;
  raid?: APICapitalRaidSeason;
}

/** Dibungkus `cache()` React: beberapa komponen dalam satu request hanya memicu 1 query Supabase. */
export const getConfiguredClans = cache(async (): Promise<ClanConfig[]> => {
  const { data, error } = await supabase
    .from("clans")
    .select("*")
    .order("id", { ascending: true });
  if (error) {
    console.error("Gagal mengambil data clans:", error.message);
    return [];
  }
  return (data ?? []) as ClanConfig[];
});

async function safe<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

/** Ambil semua clan dari Supabase beserta data API-nya. Kegagalan satu clan tidak menggagalkan yang lain. */
export async function loadClans(
  opts: { war?: boolean; raid?: boolean } = {},
): Promise<ClanBundle[]> {
  const configs = await getConfiguredClans();
  return Promise.all(
    configs.map(async (cfg) => {
      const [clan, war, raid] = await Promise.all([
        safe(() => officialClansApi.getClan(cfg.tag)),
        opts.war ? safe(() => officialClansApi.getCurrentWar(cfg.tag)) : undefined,
        opts.raid
          ? safe(async () => {
              const res = await clansApi.getCapitalRaidSeasons(cfg.tag, { limit: 1 });
              return res?.items?.[0];
            })
          : undefined,
      ]);
      return { cfg, clan, war, raid };
    }),
  );
}

export function clanBadge(b: ClanBundle): string | undefined {
  return (
    b.cfg.logo ||
    b.clan?.badgeUrls?.large ||
    b.clan?.badgeUrls?.medium ||
    b.clan?.badgeUrls?.small ||
    undefined
  );
}

/** Warna aksen kartu clan menurut nama liga (mengikuti palet desain). */
export function leagueTone(name?: string): { color: string; badge: string } {
  const n = (name ?? "").toLowerCase();
  if (n.includes("legend")) return { color: "#ef4444", badge: "badge-red" };
  if (n.includes("titan")) return { color: "#a855f7", badge: "badge-purple" };
  if (n.includes("champion")) return { color: "#fbbf24", badge: "badge-gold" };
  if (n.includes("master")) return { color: "#3b82f6", badge: "badge-blue" };
  return { color: "#6b6b7b", badge: "badge-gray" };
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .map((w) => w[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
}

export function averageTownHall(bundles: ClanBundle[]): number | null {
  const levels = bundles.flatMap((b) =>
    (b.clan?.memberList ?? []).map((m) => m.townHallLevel).filter((n) => n > 0),
  );
  if (levels.length === 0) return null;
  return levels.reduce((a, b) => a + b, 0) / levels.length;
}

/** "1d 14h" / "5h 20m" / "12m" dari sekarang sampai waktu CoC (format 20261129T120000.000Z). */
export function timeLeft(coc?: string): string | null {
  if (!coc) return null;
  const m = coc.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
  const ms = m
    ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) - Date.now()
    : new Date(coc).getTime() - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const mins = Math.floor(ms / 60000);
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const mm = mins % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${mm}m`;
  return `${mm}m`;
}

export function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

/** Tag (tanpa #) peserta CWL sebuah clan, dari tabel `cwl_members` di Supabase. */
export async function getCwlTags(clanTag: string): Promise<string[]> {
  const clean = clanTag.trim().replace(/^#/, "").toUpperCase();
  const clans = await getConfiguredClans();
  const clan = clans.find(
    (c) => String(c.tag).trim().replace(/^#/, "").toUpperCase() === clean,
  );
  if (!clan) return [];
  const { data } = await supabase
    .from("cwl_members")
    .select("tag")
    .eq("clan_id", clan.id);
  return (data ?? []).map((r) => String(r.tag).trim().replace(/^#/, "").toUpperCase());
}
