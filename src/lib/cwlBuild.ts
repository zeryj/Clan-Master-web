import {
  CWL_DAYS,
  type CwlDay,
  type CwlDayState,
  type CwlPlayer,
  type CwlResult,
  type CwlStandingRow,
  type CwlSummary,
} from "@/lib/cwlTypes";
import {
  type APIClanWar,
  type APIClanWarLeagueGroup,
  type APIWarClan,
  normalizeTag,
} from "@/lib/type";

/** Pemenang war CWL: bintang terbanyak, lalu destruksi; sama persis = seri. */
function resultOf(a: APIWarClan, b: APIWarClan): CwlResult {
  const sa = a.stars ?? 0;
  const sb = b.stars ?? 0;
  if (sa !== sb) return sa > sb ? "win" : "lose";
  const da = a.destructionPercentage ?? 0;
  const db = b.destructionPercentage ?? 0;
  if (da !== db) return da > db ? "win" : "lose";
  return "tie";
}

function dayState(state: string | undefined): CwlDayState {
  return state === "preparation" || state === "inWar" || state === "warEnded" ? state : "pending";
}

/** Poin klasemen: bintang + 10 bonus per kemenangan, tie-break destruksi. */
const standingPoints = (r: CwlStandingRow) => r.stars + r.wins * 10;

/**
 * Susun ringkasan group CWL untuk satu clan dari data group dan war tiap round.
 * `wars[i].round` berindeks 0 (Day 1 = 0).
 */
export function buildCwlSummary(
  clanTag: string,
  group: APIClanWarLeagueGroup,
  wars: { round: number; war: APIClanWar }[],
): CwlSummary {
  const ours = normalizeTag(clanTag);

  const standingMap = new Map<string, CwlStandingRow>();
  for (const c of group.clans ?? []) {
    const key = normalizeTag(c.tag);
    standingMap.set(key, {
      tag: c.tag,
      name: c.name,
      badge: c.badgeUrls?.small || c.badgeUrls?.medium,
      wins: 0,
      losses: 0,
      ties: 0,
      stars: 0,
      destruction: 0,
      isOurs: key === ours,
    });
  }

  const days: CwlDay[] = Array.from({ length: CWL_DAYS }, (_, i) => ({
    day: i + 1,
    state: "pending" as CwlDayState,
    stars: 0,
    opponentStars: 0,
    destruction: 0,
    opponentDestruction: 0,
  }));
  const players = new Map<string, CwlPlayer>();

  for (const { round, war } of wars) {
    if (round < 0 || round >= CWL_DAYS || !war?.clan || !war?.opponent) continue;
    const state = dayState(war.state);
    const started = state === "inWar" || state === "warEnded";

    // Klasemen group: hitung semua war yang sudah berjalan.
    if (started) {
      for (const [side, other] of [
        [war.clan, war.opponent],
        [war.opponent, war.clan],
      ] as const) {
        const row = standingMap.get(normalizeTag(side.tag));
        if (!row) continue;
        row.stars += side.stars ?? 0;
        row.destruction += side.destructionPercentage ?? 0;
        if (state === "warEnded") {
          const r = resultOf(side, other);
          if (r === "win") row.wins += 1;
          else if (r === "lose") row.losses += 1;
          else row.ties += 1;
        }
      }
    }

    // Detail war clan kita.
    const weAreClan = normalizeTag(war.clan.tag) === ours;
    const weAreOpp = normalizeTag(war.opponent.tag) === ours;
    if (!weAreClan && !weAreOpp) continue;
    const us = weAreClan ? war.clan : war.opponent;
    const them = weAreClan ? war.opponent : war.clan;

    days[round] = {
      day: round + 1,
      state,
      opponent: { tag: them.tag, name: them.name },
      stars: started ? (us.stars ?? 0) : 0,
      opponentStars: started ? (them.stars ?? 0) : 0,
      destruction: started ? (us.destructionPercentage ?? 0) : 0,
      opponentDestruction: started ? (them.destructionPercentage ?? 0) : 0,
      result: state === "warEnded" ? resultOf(us, them) : undefined,
    };

    if (!started) continue;
    for (const m of us.members ?? []) {
      const key = normalizeTag(m.tag);
      let p = players.get(key);
      if (!p) {
        p = { tag: m.tag, name: m.name, townHall: m.townhallLevel, days: Array.from({ length: CWL_DAYS }, () => null) };
        players.set(key, p);
      }
      p.name = m.name || p.name;
      p.townHall = m.townhallLevel ?? p.townHall;
      const atks = m.attacks ?? [];
      p.days[round] = {
        stars: atks.reduce((s, a) => s + a.stars, 0),
        dest: atks.length ? atks.reduce((s, a) => s + a.destructionPercentage, 0) / atks.length : 0,
        attacked: atks.length > 0,
      };
    }
  }

  const standings = [...standingMap.values()].sort(
    (a, b) => standingPoints(b) - standingPoints(a) || b.destruction - a.destruction,
  );

  return {
    clanTag: `#${ours}`,
    season: group.season ?? "",
    state: group.state ?? "",
    days,
    players: [...players.values()],
    standings,
  };
}
