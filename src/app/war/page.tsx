import type { Metadata } from "next";
import Image from "next/image";
import { loadClans, timeLeft } from "@/lib/clanData";
import type { APIClanWar } from "@/lib/type";

export const metadata: Metadata = { title: "Clan War", description: "Pantau status perang clan, skor bintang, dan performa serangan Clan Master." };

export const revalidate = 60;

const STATE_LABEL: Record<string, string> = {
  preparation: "Preparation",
  inWar: "In War",
  warEnded: "War Ended",
  notInWar: "Not in war",
};

function standing(war: APIClanWar): { label: string; cls: string } {
  const a = war.clan?.stars ?? 0;
  const b = war.opponent?.stars ?? 0;
  const da = war.clan?.destructionPercentage ?? 0;
  const db = war.opponent?.destructionPercentage ?? 0;
  if (a > b || (a === b && da > db)) return { label: "Leading", cls: "badge-green" };
  if (a < b || (a === b && da < db)) return { label: "Behind", cls: "badge-red" };
  return { label: "Tied", cls: "badge-gold" };
}

export default async function WarPage() {
  // Hanya tampilkan clan yang memiliki data war dan daftar peserta.
  const bundles = (await loadClans({ war: true })).filter(
    ({ war }) =>
      Boolean(war) &&
      war!.state !== "notInWar" &&
      (war!.clan?.members?.length ?? 0) > 0,
  );

  return (
    <>
      <div className="page-header">
        <h1>Current War</h1>
        <p>Live updates untuk semua clan</p>
      </div>

      <div className="stack">
        {bundles.map(({ cfg, war }) => {
          // Data war sudah difilter sebelum dirender.
          if (!war) return null;

          const per = war.attacksPerMember ?? 2;
          const total = per * (war.teamSize ?? 0);
          const left = timeLeft(war.endTime);
          const st = standing(war);
          const members = [...(war.clan.members ?? [])].sort(
            (a, b) => (a.mapPosition ?? 99) - (b.mapPosition ?? 99),
          );

          return (
            <section key={cfg.id}>
              <div className="war-score">
                <div className="war-side ours">
                  <div className="clan-name">{war.clan.name || cfg.name}</div>
                  <div className="stars">{war.clan.stars ?? 0} ★</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-3)" }}>
                    {war.clan.attacks ?? 0}/{total} attacks used
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-3)" }}>
                    {Number(war.clan.destructionPercentage ?? 0).toFixed(1)}%
                  </div>
                </div>
                <div className="vs-badge">VS</div>
                <div className="war-side enemy">
                  <div className="clan-name">{war.opponent.name || "Opponent"}</div>
                  <div className="stars">{war.opponent.stars ?? 0} ★</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-3)" }}>
                    {war.opponent.attacks ?? 0}/{total} attacks used
                  </div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-3)" }}>
                    {Number(war.opponent.destructionPercentage ?? 0).toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {war.clan.badgeUrls?.small && (
                      <Image src={war.clan.badgeUrls.small} alt="" width={24} height={24} />
                    )}
                    Our Attacks · {war.teamSize} vs {war.teamSize}
                  </h2>
                  <span style={{ display: "flex", gap: 6 }}>
                    <span className="badge badge-gray">
                      {STATE_LABEL[war.state] ?? war.state}
                      {left ? ` · ${left}` : ""}
                    </span>
                    <span className={`badge ${st.cls}`}>{st.label}</span>
                  </span>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table className="player-table">
                    <thead>
                      <tr>
                        <th>Player</th>
                        <th>Attacks</th>
                        <th>Stars</th>
                        <th>Destruction</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => {
                        const atk = m.attacks ?? [];
                        const used = atk.length;
                        const stars = atk.reduce((s, a) => s + a.stars, 0);
                        const dest = used
                          ? Math.round(atk.reduce((s, a) => s + a.destructionPercentage, 0) / used)
                          : 0;
                        const pct = used === 0 ? 100 : (used / per) * 100;
                        const barClass = used === 0 ? "empty" : used < per ? "partial" : "";
                        return (
                          <tr key={m.tag} className="static">
                            <td>
                              <span className="player-name">
                                {m.mapPosition ? `${m.mapPosition}. ` : ""}
                                {m.name}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span>
                                  {used}/{per}
                                </span>
                                <div className="attack-bar">
                                  <div className={`attack-bar-fill ${barClass}`} style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            </td>
                            <td style={{ fontWeight: 700, color: "var(--gold)" }}>{stars} ★</td>
                            <td>{dest}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
