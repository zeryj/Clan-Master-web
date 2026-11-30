"use client";

import { usePathname } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import {
  LbCard,
  LegendControls,
  RankNum,
  type SortOption,
  StatRow,
  Stars,
  TierIcon,
  signed,
} from "@/components/legend";
import {
  type LegendBattleLogItem,
  type LegendMember,
  useLegendLeaderboard,
} from "@/hook/useLegendLeaderboard";

export type { SortOption };

/** Maksimal serangan/pertahanan per divisi. */
const CAP: Record<2 | 3, number> = { 2: 30, 3: 24 };

export default function LegendLeaderboard() {
  const pathname = usePathname();
  const selectedId: 2 | 3 = pathname?.startsWith("/leagues/legends/3") ? 3 : 2;

  const [sortBy, setSortBy] = useState<SortOption>("trophies");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedTag, setExpandedTag] = useState<string | null>(null);

  const { members, total, loading, isFetching, error, refetch } =
    useLegendLeaderboard(selectedId);

  const processed = useMemo(() => {
    const q = searchTerm.trim().toLowerCase().replace(/^#/, "");
    const list = members.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.tag.toLowerCase().replace("#", "").includes(q),
    );
    const byTrophies = (a: LegendMember, b: LegendMember) => (b.trophies ?? 0) - (a.trophies ?? 0);
    return [...list].sort((a, b) => {
      if (sortBy === "atk") return (b.ThropyAtk ?? 0) - (a.ThropyAtk ?? 0) || byTrophies(a, b);
      if (sortBy === "def") return (b.ThropyDef ?? 0) - (a.ThropyDef ?? 0) || byTrophies(a, b);
      return byTrophies(a, b);
    });
  }, [members, searchTerm, sortBy]);

  const trophyList = members.map((m) => m.trophies ?? 0);
  const highest = trophyList.length ? Math.max(...trophyList) : 0;
  const average = trophyList.length ? trophyList.reduce((a, b) => a + b, 0) / trophyList.length : 0;
  const top = [...members].sort((a, b) => (b.trophies ?? 0) - (a.trophies ?? 0))[0];
  const roman = selectedId === 2 ? "II" : "III";

  return (
    <>
      <div className="page-header">
        <h1>Ranked Leaderboard</h1>
        <p>Legend League {roman} · trofi seluruh member clan</p>
      </div>

      <LegendControls
        total={total}
        sortBy={sortBy}
        onSort={setSortBy}
        searchTerm={searchTerm}
        onSearch={setSearchTerm}
        onRefresh={() => refetch()}
        refreshing={isFetching}
      />

      {error && <div className="alert">Terjadi kesalahan saat memuat data: {error}</div>}

      {!loading && !error && (
        <StatRow players={members.length} highest={highest} average={average} topName={top?.name} />
      )}

      <LbCard title={`Legend League ${roman}`} badge={`${processed.length} players`}>
        {loading ? (
          <p className="empty-state">
            <span className="spin">↻</span> Memuat data Legend League {roman}...
          </p>
        ) : processed.length === 0 ? (
          <p className="empty-state">
            {searchTerm
              ? `Tidak ada pemain yang cocok dengan "${searchTerm}".`
              : `Belum ada data anggota untuk Legend League ${roman}.`}
          </p>
        ) : (
          <table className="player-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th className="num">Trofi</th>
                <th className="hide-mobile">Serangan</th>
                <th className="hide-mobile">Pertahanan</th>
                <th aria-label="Detail" />
              </tr>
            </thead>
            <tbody>
              {processed.map((m, i) => (
                <MemberRow
                  key={m.tag}
                  rank={i + 1}
                  divisionId={selectedId}
                  member={m}
                  open={expandedTag === m.tag}
                  onToggle={() => setExpandedTag((p) => (p === m.tag ? null : m.tag))}
                />
              ))}
            </tbody>
          </table>
        )}
      </LbCard>
    </>
  );
}

function SideCell({
  trophies,
  log,
  avgStars,
  avgDest,
  cap,
  tone,
}: {
  trophies?: number;
  log?: LegendBattleLogItem[];
  avgStars?: number;
  avgDest?: number;
  cap: number;
  tone: "up" | "down";
}) {
  if (!log) return <span className="muted">Season History</span>;
  return (
    <div className="cell-pair">
      <b className={tone}>{signed(trophies ?? 0)}</b>
      <small>
        {log.length}/{cap} · {avgStars ?? 0}★ avg · {avgDest ?? 0}%
      </small>
    </div>
  );
}

function MemberRow({
  rank,
  divisionId,
  member,
  open,
  onToggle,
}: {
  rank: number;
  divisionId: 2 | 3;
  member: LegendMember;
  open: boolean;
  onToggle: () => void;
}) {
  const cap = CAP[divisionId];
  const atkCell = (
    <SideCell
      trophies={member.ThropyAtk}
      log={member.rankedAtk}
      avgStars={member.AvgStarAtk}
      avgDest={member.AvgDestructionAtk}
      cap={cap}
      tone="up"
    />
  );
  const defCell = (
    <SideCell
      trophies={member.ThropyDef}
      log={member.rankedDef}
      avgStars={member.AvgStarDef}
      avgDest={member.AvgDestructionDef}
      cap={cap}
      tone="down"
    />
  );

  return (
    <Fragment>
      <tr
        className={`lb-row${open ? " open" : ""}`}
        onClick={onToggle}
        tabIndex={0}
        aria-expanded={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        <td>
          <RankNum pos={rank} />
        </td>
        <td>
          <span className="player-name">
            <TierIcon url={member.leagueTier?.iconUrls?.small} name={member.leagueTier?.name} />
            <span>
              {member.name || "Tanpa Nama"}
              <span className="sub mono">{member.tag}</span>
            </span>
          </span>
          <span className="only-mobile sub">
            ⚔ <span className="up">{signed(member.ThropyAtk ?? 0)}</span> · 🛡{" "}
            <span className="down">{signed(member.ThropyDef ?? 0)}</span>
          </span>
        </td>
        <td className="num gold" style={{ fontWeight: 800 }}>
          {(member.trophies ?? 0).toLocaleString()}
        </td>
        <td className="hide-mobile">{atkCell}</td>
        <td className="hide-mobile">{defCell}</td>
        <td className="num">
          <span className="lb-chevron" aria-hidden="true">
            ▾
          </span>
        </td>
      </tr>

      {open && (
        <tr className="lb-detail static">
          <td colSpan={6}>
            {member.error ? (
              <p className="down">{member.error}</p>
            ) : (
              <div className="lb-grid">
                <BattleBox
                  kind="atk"
                  title="Riwayat Serangan"
                  log={member.rankedAtk}
                  avgStars={member.AvgStarAtk}
                  avgDest={member.AvgDestructionAtk}
                />
                <BattleBox
                  kind="def"
                  title="Riwayat Bertahan"
                  log={member.rankedDef}
                  avgStars={member.AvgStarDef}
                  avgDest={member.AvgDestructionDef}
                />
              </div>
            )}
          </td>
        </tr>
      )}
    </Fragment>
  );
}

function BattleBox({
  kind,
  title,
  log,
  avgStars,
  avgDest,
}: {
  kind: "atk" | "def";
  title: string;
  log?: LegendBattleLogItem[];
  avgStars?: number;
  avgDest?: number;
}) {
  return (
    <div className={`lb-box ${kind}`}>
      <div className="lb-box-title">
        <span>
          {kind === "atk" ? "⚔" : "🛡"} {title} ({log?.length ?? 0})
        </span>
        <small className="mono">
          Avg: {avgStars ?? 0}★ / {avgDest ?? 0}%
        </small>
      </div>
      {log && log.length > 0 ? (
        <div className="chips">
          {log.map((b, idx) => {
            const stars = b.stars ?? 0;
            return (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: log tidak punya id unik
                key={idx}
                className={`chip${stars === 3 ? (kind === "atk" ? " good" : " bad") : ""}`}
              >
                <Stars n={stars} /> {b.destructionPercentage ?? 0}%
              </span>
            );
          })}
        </div>
      ) : (
        <p className="muted" style={{ fontSize: "0.8rem" }}>
          {kind === "atk" ? "Belum ada log serangan." : "Belum ada log pertahanan."}
        </p>
      )}
    </div>
  );
}
