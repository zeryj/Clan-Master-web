import type { Metadata } from "next";
import { formatCompact, loadClans, timeLeft } from "@/lib/clanData";

export const metadata: Metadata = { title: "Raid Weekend", description: "Lihat kontribusi pemain dan progres Capital Raid Weekend Clan Master." };

export const revalidate = 120;

export default async function RaidPage() {
  // Sembunyikan clan yang belum memiliki data raid weekend atau daftar raider.
  const bundles = (await loadClans({ raid: true })).filter(
    ({ raid }) => Boolean(raid) && (raid!.members?.length ?? 0) > 0,
  );

  return (
    <>
      <div className="page-header">
        <h1>Raid Weekend</h1>
        <p>Capital raid terbaru dari setiap clan</p>
      </div>

      <div className="stack">
        {bundles.map(({ cfg, raid }) => {
          // Data raid sudah difilter sebelum dirender.
          if (!raid) return null;

          const ongoing = raid.state === "ongoing";
          const left = timeLeft(raid.endTime);
          const members = [...(raid.members ?? [])].sort(
            (a, b) => b.capitalResourcesLooted - a.capitalResourcesLooted,
          );
          const attacksUsed = members.reduce((s, m) => s + m.attacks, 0);
          const attackCap = members.reduce((s, m) => s + m.attackLimit + m.bonusAttackLimit, 0);
          const pct = attackCap ? Math.round((attacksUsed / attackCap) * 100) : 0;

          return (
            <section key={cfg.id}>
              <div className="section-title">
                <h2>{cfg.name}</h2>
                <span className={`badge ${ongoing ? "badge-green" : "badge-gray"}`}>
                  {ongoing ? `Active${left ? ` · ends in ${left}` : ""}` : "Ended"}
                </span>
              </div>

              <div className="grid-4" style={{ marginBottom: 20 }}>
                <div className="stat-card">
                  <div className="label">Total Loot</div>
                  <div className="value" style={{ color: "var(--gold)" }}>
                    {formatCompact(raid.capitalTotalLoot ?? 0)}
                  </div>
                  <div className="sub">Capital Gold</div>
                </div>
                <div className="stat-card">
                  <div className="label">Districts</div>
                  <div className="value">{raid.enemyDistrictsDestroyed ?? 0}</div>
                  <div className="sub">Destroyed</div>
                </div>
                <div className="stat-card">
                  <div className="label">Attacks Used</div>
                  <div className="value">
                    {attackCap ? `${attacksUsed}/${attackCap}` : (raid.totalAttacks ?? 0)}
                  </div>
                  <div className="sub">
                    {attackCap ? `${attackCap - attacksUsed} remaining` : "Total attacks"}
                  </div>
                </div>
                <div className="stat-card">
                  <div className="label">Raids Completed</div>
                  <div className="value" style={{ color: "var(--red)" }}>
                    {raid.raidsCompleted ?? 0}
                  </div>
                  <div className="sub">{attackCap ? `${pct}% attacks used` : "Keep pushing"}</div>
                </div>
              </div>

              {attackCap > 0 && (
                <div className="card" style={{ marginBottom: 20 }}>
                  <div className="card-header">
                    <h2>Raid Progress</h2>
                  </div>
                  <div style={{ padding: "16px 18px" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "0.8rem",
                        color: "var(--text-2)",
                        marginBottom: 4,
                      }}
                    >
                      <span>Attacks used</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              )}

              <div className="card">
                <div className="card-header">
                  <h2>Top Raiders</h2>
                  <span className="badge badge-gold">Leaderboard</span>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table className="player-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Player</th>
                        <th>Attacks</th>
                        <th>Loot</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m, i) => (
                        <tr key={m.tag} className="static">
                          <td>
                            <span className={`rank-num ${i < 3 ? "top" : ""}`}>{i + 1}</span>
                          </td>
                          <td>
                            <span className="player-name">{m.name}</span>
                          </td>
                          <td>
                            {m.attacks}/{m.attackLimit + m.bonusAttackLimit}
                          </td>
                          <td style={{ fontWeight: 700, color: "var(--gold)" }}>
                            {formatCompact(m.capitalResourcesLooted)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {members.length === 0 && <p className="empty-state">Belum ada data raider.</p>}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
