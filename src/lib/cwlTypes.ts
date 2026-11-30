/** Tipe data ringkasan group CWL (dipakai server dan komponen client). */

export const CWL_DAYS = 7;

export type CwlDayState = "pending" | "preparation" | "inWar" | "warEnded";
export type CwlResult = "win" | "lose" | "tie";

/** Performa satu pemain pada satu hari. `null` di `CwlPlayer.days` = tidak masuk lineup / war belum mulai. */
export interface CwlPlayerDay {
  stars: number;
  /** Persentase destruksi serangan (0 jika belum menyerang). */
  dest: number;
  attacked: boolean;
}

export interface CwlPlayer {
  tag: string;
  name: string;
  townHall?: number;
  /** Indeks 0..6 = Day 1..7. */
  days: (CwlPlayerDay | null)[];
}

export interface CwlDay {
  day: number;
  state: CwlDayState;
  opponent?: { tag: string; name: string };
  stars: number;
  opponentStars: number;
  destruction: number;
  opponentDestruction: number;
  /** Hanya terisi saat war sudah selesai. */
  result?: CwlResult;
}

export interface CwlStandingRow {
  tag: string;
  name: string;
  badge?: string;
  wins: number;
  losses: number;
  ties: number;
  stars: number;
  destruction: number;
  isOurs: boolean;
}

export interface CwlSummary {
  clanTag: string;
  /** Format "YYYY-MM". */
  season: string;
  /** Status group dari API: preparation | inWar | ended | notInWar. */
  state: string;
  days: CwlDay[];
  players: CwlPlayer[];
  standings: CwlStandingRow[];
}
