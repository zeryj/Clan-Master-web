"use client";

import { Fragment, useMemo, useState } from "react";
import {
  LbCard,
  LegendControls,
  RankNum,
  type SortOption,
  StatRow,
  TierIcon,
  signed,
} from "@/components/legend";
import {
  type LegendBattleLogItem,
  type LegendMember,
  useLegendLeaderboard,
} from "@/hook/useLegend1Leaderboard";

export type { SortOption };

function atkTrophiesOf(m: LegendMember): number {
  return Number(
    m.totalattackTrophies ??
      m.stat?.attackTrophies ??
      m.stat?.attack?.trophies ??
      m.rankedHistory?.items?.[0]?.attackTrophies ??
      0,
  );
}

function defTrophiesOf(m: LegendMember): number {
  return Number(
    m.totaldefenseTrophies ??
      m.stat?.defenseTrophies ??
      m.stat?.defense?.trophies ??
      m.rankedHistory?.items?.[0]?.defenseTrophies ??
      0,
  );
}

export default function Legend1Leaderboard() {
  const [sortBy, setSortBy] = useState<SortOption>("trophies");
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedTag, setExpandedTag] = useState<string | null>(null);

  const { members, total, loading, isFetching, error, refetch } = useLegendLeaderboard(1);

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
      if (sortBy === "atk") return atkTrophiesOf(b) - atkTrophiesOf(a) || byTrophies(a, b);
      if (sortBy === "def") return defTrophiesOf(b) - defTrophiesOf(a) || byTrophies(a, b);
      return byTrophies(a, b);
    });
  }, [members, searchTerm, sortBy]);

  const trophyList = members.map((m) => m.trophies ?? 0);
  const highest = trophyList.length ? Math.max(...trophyList) : 0;
  const average = trophyList.length ? trophyList.reduce((a, b) => a + b, 0) / trophyList.length : 0;
  const top = [...members].sort((a, b) => (b.trophies ?? 0) - (a.trophies ?? 0))[0];

  return (
    <>
      <div className="page-header">
        <h1>Ranked Leaderboard</h1>
        <p>Legend League I · trofi seluruh member clan</p>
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

      <LbCard title="Legend League I" badge={`${processed.length} players`}>
        {loading ? (
          <p className="empty-state">
            <span className="spin">↻</span> Memuat data Legend League I...
          </p>
        ) : processed.length === 0 ? (
          <p className="empty-state">
            {searchTerm
              ? `Tidak ada pemain yang cocok dengan "${searchTerm}".`
              : "Belum ada data anggota untuk Legend League I."}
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

function MemberRow({
  rank,
  member,
  open,
  onToggle,
}: {
  rank: number;
  member: LegendMember;
  open: boolean;
  onToggle: () => void;
}) {
  const latest = member.rankedHistory?.items?.[0];
  const stat = member.stat && !Array.isArray(member.stat) ? member.stat : null;
  const atkCount = stat?.attacks ?? latest?.attacks ?? 0;
  const defCount = stat?.defenses ?? latest?.defenses ?? 0;
  const atkT = member.totalattackTrophies ?? atkTrophiesOf(member);
  const defT = member.totaldefenseTrophies ?? defTrophiesOf(member);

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
            ⚔ <span className="up">{signed(atkT)}</span> · 🛡 <span className="down">{signed(defT)}</span>
          </span>
        </td>
        <td className="num gold" style={{ fontWeight: 800 }}>
          {(member.trophies ?? 0).toLocaleString()}
        </td>
        <td className="hide-mobile">
          <div className="cell-pair">
            <b className="up">{signed(atkT)}</b>
            <small>{atkCount} atk</small>
          </div>
        </td>
        <td className="hide-mobile">
          <div className="cell-pair">
            <b className="down">{signed(defT)}</b>
            <small>{defCount} def</small>
          </div>
        </td>
        <td className="num">
          <span className="lb-chevron" aria-hidden="true">
            ▾
          </span>
        </td>
      </tr>

      {open && (
        <tr className="lb-detail static">
          <td colSpan={6}>
            {member.error ? <p className="down">{member.error}</p> : <DayList member={member} />}
          </td>
        </tr>
      )}
    </Fragment>
  );
}

function DayList({ member }: { member: LegendMember }) {
  const [openDay, setOpenDay] = useState<string | null>(null);
  const items = member.rankedHistory?.items ?? [];

  return (
    <div>
      <div className="lb-box-title" style={{ marginBottom: 10 }}>
        <span>🕒 {member.seasonStart ?? "Riwayat harian"}</span>
        <span className="gold">🏆 {member.trophies}</span>
      </div>

      {items.length === 0 ? (
        <p className="muted" style={{ fontSize: "0.85rem" }}>
          Belum ada riwayat harian Legend League.
        </p>
      ) : (
        <div className="day-list">
          {items.map((item) => {
            const net = item.trophies ?? 0;
            const dayOpen = openDay === item.day;
            const log = member.rankday?.find((r) => r.day === item.day)?.battlelog;
            const attacks = log?.attacks ?? [];
            const defenses = log?.defenses ?? [];

            return (
              <div className="day-row" key={`${member.tag}-${item.day}`}>
                <button
                  type="button"
                  className="day-head"
                  onClick={() => setOpenDay(dayOpen ? null : item.day)}
                  aria-expanded={dayOpen}
                >
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {item.day}
                  </span>
                  <span className={net >= 0 ? "up" : "down"} style={{ fontWeight: 800 }}>
                    🏆 {signed(net)}
                  </span>
                  <span className="up" style={{ fontWeight: 700 }}>
                    ⚔ {signed(item.attackTrophies ?? 0)}{" "}
                    <small className="muted">{item.attacks ?? 0}/8</small>
                  </span>
                  <span className="down" style={{ fontWeight: 700 }}>
                    🛡 {item.defenseTrophies ?? 0}{" "}
                    <small className="muted">{item.defenses ?? 0}/8</small>
                  </span>
                </button>

                {dayOpen && (
                  <div className="day-body">
                    {attacks.length > 0 || defenses.length > 0 ? (
                      <div className="lb-grid">
                        <BattleList kind="atk" title="Attack" battles={attacks} />
                        <BattleList kind="def" title="Defense" battles={defenses} />
                      </div>
                    ) : (
                      <p className="muted" style={{ fontSize: "0.8rem" }}>
                        Detail battlelog tidak tersedia untuk tanggal ini.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BattleList({
  kind,
  title,
  battles,
}: {
  kind: "atk" | "def";
  title: string;
  battles: LegendBattleLogItem[];
}) {
  return (
    <div>
      <div className={`lb-box-title ${kind === "atk" ? "up" : "down"}`}>
        <span>
          {kind === "atk" ? "⚔" : "🛡"} {title} ({battles.length})
        </span>
      </div>
      {battles.length === 0 ? (
        <p className="muted" style={{ fontSize: "0.8rem" }}>
          {kind === "atk" ? "Belum ada data serangan." : "Belum ada data pertahanan."}
        </p>
      ) : (
        battles.map((b, idx) => {
          const time = b.time
            ? new Date(b.time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
            : null;
          const t = b.trophies ?? 0;
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: battlelog tidak punya id unik
              key={`${kind}-${b.time ?? idx}-${idx}`}
              className={`battle ${kind}${b.stars === 3 ? " three" : ""}`}
            >
              <span className="t mono">{time ?? "—"}</span>
              <span className="gold" style={{ fontWeight: 700 }}>
                {b.stars ?? 0}★
              </span>
              <span>{b.destruction ?? 0}%</span>
              <span className={kind === "atk" ? "up" : "down"} style={{ fontWeight: 700 }}>
                🏆 {signed(t)}
              </span>
            </div>
          );
        })
      )}
    </div>
  );
}
