"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { CwlDay, CwlDayState, CwlResult, CwlSummary } from "@/lib/cwlTypes";

type Tab = "all" | number;

const MEDALS = ["🥇", "🥈", "🥉"];

const DAY_BADGE: Record<CwlDayState, { label: string; cls: string }> = {
  pending: { label: "Belum mulai", cls: "badge-gray" },
  preparation: { label: "Persiapan", cls: "badge-blue" },
  inWar: { label: "Berlangsung", cls: "badge-gold" },
  warEnded: { label: "Selesai", cls: "badge-gray" },
};

const RESULT_BADGE: Record<CwlResult, { label: string; cls: string; color: string }> = {
  win: { label: "Menang", cls: "badge-green", color: "var(--green)" },
  lose: { label: "Kalah", cls: "badge-red", color: "var(--red)" },
  tie: { label: "Seri", cls: "badge-gold", color: "var(--gold)" },
};

const isStarted = (d: CwlDay) => d.state === "inWar" || d.state === "warEnded";

export default function CwlGroupView({ summary }: { summary: CwlSummary }) {
  const [tab, setTab] = useState<Tab>("all");

  const scopeDays = useMemo(
    () => summary.days.filter((d) => isStarted(d) && (tab === "all" || d.day === tab)),
    [summary.days, tab],
  );

  // Performa pemain pada rentang yang dipilih (Day 1-7 atau satu hari).
  const rows = useMemo(() => {
    const idxs = tab === "all" ? summary.days.map((_, i) => i) : [tab - 1];
    return summary.players
      .map((p) => {
        let stars = 0;
        let attacks = 0;
        let lineups = 0;
        let missed = 0;
        let destSum = 0;
        for (const i of idxs) {
          const d = p.days[i];
          if (!d) continue;
          lineups += 1;
          if (d.attacked) {
            attacks += 1;
            stars += d.stars;
            destSum += d.dest;
          } else if (summary.days[i]?.state === "warEnded") {
            missed += 1;
          }
        }
        return {
          tag: p.tag,
          name: p.name,
          th: p.townHall,
          stars,
          attacks,
          lineups,
          missed,
          avgDest: attacks ? destSum / attacks : 0,
        };
      })
      .filter((r) => r.lineups > 0)
      .sort(
        (a, b) =>
          b.stars - a.stars ||
          b.avgDest - a.avgDest ||
          b.attacks - a.attacks ||
          a.name.localeCompare(b.name),
      );
  }, [summary, tab]);

  const top3 = rows.filter((r) => r.attacks > 0).slice(0, 3);

  const totalStars = scopeDays.reduce((s, d) => s + d.stars, 0);
  const avgStars = scopeDays.length ? totalStars / scopeDays.length : 0;
  const missedTotal = rows.reduce((s, r) => s + r.missed, 0);
  const wins = scopeDays.filter((d) => d.result === "win").length;
  const losses = scopeDays.filter((d) => d.result === "lose").length;
  const ties = scopeDays.filter((d) => d.result === "tie").length;
  const finished = wins + losses + ties;
  const selectedDay = tab === "all" ? null : summary.days[tab - 1];

  const scopeLabel = tab === "all" ? "Day 1–7" : `Day ${tab}`;

  return (
    <>
      <div className="round-tabs" role="tablist" aria-label="Pilih hari CWL">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "all"}
          className={`round-tab${tab === "all" ? " active" : ""}`}
          onClick={() => setTab("all")}
        >
          Semua
        </button>
        {summary.days.map((d) => (
          <button
            key={d.day}
            type="button"
            role="tab"
            aria-selected={tab === d.day}
            className={`round-tab${tab === d.day ? " active" : ""}`}
            onClick={() => setTab(d.day)}
            disabled={d.state === "pending"}
            style={d.state === "pending" ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
          >
            Day {d.day}
          </button>
        ))}
      </div>

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="label">Total Stars</div>
          <div className="value">{totalStars}</div>
          <div className="sub">{scopeDays.length} war berjalan/selesai</div>
        </div>
        <div className="stat-card">
          <div className="label">Avg Stars</div>
          <div className="value">{scopeDays.length ? avgStars.toFixed(1) : "—"}</div>
          <div className="sub">Per war</div>
        </div>
        <div className="stat-card">
          <div className="label">Missed</div>
          <div className="value" style={{ color: missedTotal > 0 ? "var(--red)" : "var(--green)" }}>
            {missedTotal}
          </div>
          <div className="sub">Serangan terlewat</div>
        </div>
        <div className="stat-card">
          <div className="label">Record</div>
          {selectedDay ? (
            <>
              <div
                className="value"
                style={{ color: selectedDay.result ? RESULT_BADGE[selectedDay.result].color : undefined, fontSize: "1.25rem" }}
              >
                {selectedDay.result ? RESULT_BADGE[selectedDay.result].label : DAY_BADGE[selectedDay.state].label}
              </div>
              <div className="sub">
                {selectedDay.opponent ? `vs ${selectedDay.opponent.name}` : "Lawan belum ditentukan"}
              </div>
            </>
          ) : (
            <>
              <div className="value" style={{ color: finished ? "var(--green)" : undefined }}>
                {finished ? `${wins}-${losses}${ties ? `-${ties}` : ""}` : "—"}
              </div>
              <div className="sub">
                {finished ? `${Math.round((wins / finished) * 100)}% menang` : "Belum ada war selesai"}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h2>Top 3 Stars · {scopeLabel}</h2>
          <span className="badge badge-gold">★ Terbanyak</span>
        </div>
        {top3.length > 0 ? (
          <div
            style={{
              display: "grid",
              gap: 12,
              padding: 16,
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            }}
          >
            {top3.map((r, i) => (
              <div className="stat-card" key={r.tag} style={{ background: "var(--surface-2)" }}>
                <div className="label">
                  {MEDALS[i]} Peringkat {i + 1}
                </div>
                <div className="value" style={{ color: "var(--gold)" }}>
                  {r.stars} ★
                </div>
                <div style={{ fontWeight: 700, fontSize: "0.9rem", marginTop: 4 }}>{r.name}</div>
                <div className="sub">
                  {r.attacks}/{r.lineups} serangan · {r.avgDest.toFixed(1)}% rata-rata
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state">Belum ada serangan pada {scopeLabel}.</p>
        )}
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <h2>Player Performance · {scopeLabel}</h2>
          <span className="badge badge-gold">Sorted by Stars</span>
        </div>
        {rows.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table className="player-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Player</th>
                  <th className="hide-mobile">TH</th>
                  <th>Stars</th>
                  <th>Attacks</th>
                  <th>Missed</th>
                  <th className="hide-mobile">Avg Dest%</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.tag} className="static">
                    <td>
                      <span className={`rank-num ${i < 3 ? "top" : ""}`}>{i + 1}</span>
                    </td>
                    <td>
                      <span className="player-name">{r.name}</span>
                    </td>
                    <td className="hide-mobile">
                      {r.th ? (
                        <span className={`th-badge ${r.th >= 16 ? "high" : ""}`}>{r.th}</span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td style={{ fontWeight: 700, color: "var(--gold)" }}>{r.stars}</td>
                    <td>
                      {r.attacks}/{r.lineups}
                    </td>
                    <td style={{ color: r.missed > 0 ? "var(--red)" : "var(--green)" }}>{r.missed}</td>
                    <td className="hide-mobile">{r.attacks ? `${r.avgDest.toFixed(1)}%` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">Belum ada data pemain untuk {scopeLabel}.</p>
        )}
      </div>

      <div className="stack">
        <div className="card">
          <div className="card-header">
            <h2>Klasemen Group</h2>
            <span className="badge badge-gray">{summary.standings.length} clan</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="player-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Clan</th>
                  <th>W-L</th>
                  <th>Stars</th>
                  <th className="hide-mobile">Dest%</th>
                </tr>
              </thead>
              <tbody>
                {summary.standings.map((c, i) => (
                  <tr
                    key={c.tag}
                    className="static"
                    style={c.isOurs ? { background: "var(--red-soft)" } : undefined}
                  >
                    <td>
                      <span className={`rank-num ${i < 3 ? "top" : ""}`}>{i + 1}</span>
                    </td>
                    <td>
                      <span className="player-name">
                        {c.badge && <Image src={c.badge} alt="" width={24} height={24} />}
                        {c.name}
                      </span>
                    </td>
                    <td>
                      {c.wins}-{c.losses}
                      {c.ties ? `-${c.ties}` : ""}
                    </td>
                    <td style={{ fontWeight: 700, color: "var(--gold)" }}>{c.stars}</td>
                    <td className="hide-mobile">{c.destruction.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2>Hasil per Hari</h2>
            <span className="badge badge-gray">Day 1–7</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="player-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Lawan</th>
                  <th>Skor</th>
                  <th>Hasil</th>
                </tr>
              </thead>
              <tbody>
                {summary.days.map((d) => {
                  const badge = d.result ? RESULT_BADGE[d.result] : DAY_BADGE[d.state];
                  return (
                    <tr key={d.day} className="static">
                      <td>
                        <span className="rank-num">{d.day}</span>
                      </td>
                      <td>{d.opponent?.name ?? <span className="muted">—</span>}</td>
                      <td>
                        {isStarted(d) ? (
                          <>
                            <span style={{ fontWeight: 700, color: "var(--gold)" }}>{d.stars}</span>
                            {" – "}
                            {d.opponentStars} ★
                          </>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${badge.cls}`}>{badge.label}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
