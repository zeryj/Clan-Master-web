"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type SortOption = "trophies" | "atk" | "def";

const DIVISIONS = [
  { id: 1, label: "Legend I" },
  { id: 2, label: "Legend II" },
  { id: 3, label: "Legend III" },
] as const;

/** Tab pilihan divisi Legend (memakai gaya round-tab dari desain). */
export function DivisionTabs({ total }: { total: number }) {
  const pathname = usePathname() ?? "";
  return (
    <div className="round-tabs" role="tablist" aria-label="Divisi Legend League">
      {DIVISIONS.map((d) => {
        const active = pathname.startsWith(`/leagues/legends/${d.id}`);
        return (
          <Link
            key={d.id}
            href={`/leagues/legends/${d.id}`}
            className={`round-tab${active ? " active" : ""}`}
            role="tab"
            aria-selected={active}
          >
            {d.label}
            {active && <span className="badge badge-red">{total}</span>}
          </Link>
        );
      })}
    </div>
  );
}

interface ControlsProps {
  total: number;
  sortBy: SortOption;
  onSort: (s: SortOption) => void;
  searchTerm: string;
  onSearch: (v: string) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

export function LegendControls({
  total,
  sortBy,
  onSort,
  searchTerm,
  onSearch,
  onRefresh,
  refreshing,
}: ControlsProps) {
  const chip = (id: SortOption, label: string) => (
    <button
      key={id}
      type="button"
      className={`filter-btn${sortBy === id ? " active" : ""}`}
      onClick={() => onSort(id)}
      aria-pressed={sortBy === id}
    >
      {label}
    </button>
  );

  return (
    <div className="lb-controls">
      <DivisionTabs total={total} />
      <div className="filters">
        <input
          className="search-input"
          value={searchTerm}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search player..."
          aria-label="Cari pemain atau tag"
        />
        <span className="lb-sort-label">Urutkan</span>
        {chip("trophies", "🏆 Trofi")}
        {chip("atk", "⚔ Serangan")}
        {chip("def", "🛡 Pertahanan")}
        <button type="button" className="filter-btn" onClick={onRefresh} disabled={refreshing}>
          <span className={refreshing ? "spin" : ""}>↻</span> Refresh
        </button>
      </div>
    </div>
  );
}

export function StatRow({
  players,
  highest,
  average,
  topName,
}: {
  players: number;
  highest: number;
  average: number;
  topName?: string;
}) {
  return (
    <div className="grid-4" style={{ marginBottom: 20 }}>
      <div className="stat-card">
        <div className="label">Players</div>
        <div className="value">{players}</div>
        <div className="sub">Di divisi ini</div>
      </div>
      <div className="stat-card">
        <div className="label">Highest</div>
        <div className="value" style={{ color: "var(--gold)" }}>
          {highest ? highest.toLocaleString() : "—"}
        </div>
        <div className="sub">Trofi tertinggi</div>
      </div>
      <div className="stat-card">
        <div className="label">Average</div>
        <div className="value">{average ? Math.round(average).toLocaleString() : "—"}</div>
        <div className="sub">Rata-rata trofi</div>
      </div>
      <div className="stat-card">
        <div className="label">Top Player</div>
        <div
          className="value"
          style={{ fontSize: "1.05rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
        >
          {topName || "—"}
        </div>
        <div className="sub">Peringkat 1</div>
      </div>
    </div>
  );
}

export function RankNum({ pos }: { pos: number }) {
  return <span className={`rank-num ${pos <= 3 ? "top" : ""}`}>{pos}</span>;
}

export function TierIcon({ url, name }: { url?: string; name?: string }) {
  if (!url) return null;
  return (
    <Image
      src={url}
      alt={name ?? "League"}
      width={28}
      height={28}
      className="tier-icon"
      style={{ width: 28, height: 28 }}
    />
  );
}

export function Stars({ n }: { n: number }) {
  return <>{"★".repeat(Math.max(0, Math.min(3, n)))}{"☆".repeat(Math.max(0, 3 - n))}</>;
}

export function LbCard({ title, badge, children }: { title: string; badge?: string; children: ReactNode }) {
  return (
    <div className="card">
      <div className="card-header">
        <h2>{title}</h2>
        {badge && <span className="badge badge-gold">{badge}</span>}
      </div>
      <div style={{ overflowX: "auto" }}>{children}</div>
    </div>
  );
}

export function signed(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}
