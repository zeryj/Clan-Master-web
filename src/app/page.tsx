import Image from "next/image";
import Link from "next/link";
import Hero from "@/components/Hero";
import {
  averageTownHall,
  clanBadge,
  initials,
  leagueTone,
  loadClans,
  timeLeft,
} from "@/lib/clanData";
import { normalizeTag } from "@/lib/type";

export const revalidate = 120;

export default async function Home() {
  const bundles = await loadClans({ war: true, raid: true });

  const totalMembers = bundles.reduce((s, b) => s + (b.clan?.members ?? 0), 0);
  const avgTh = averageTownHall(bundles);
  const warring = bundles.find(
    (b) => b.war && (b.war.state === "inWar" || b.war.state === "preparation"),
  );
  const raiding = bundles.find((b) => b.raid?.state === "ongoing");
  const raidLeft = timeLeft(raiding?.raid?.endTime);

  return (
    <>
      <Hero />

      <div className="grid-4">
        <div className="stat-card">
          <div className="label">Total Members</div>
          <div className="value">{totalMembers || "—"}</div>
          <div className="sub">Across {bundles.length} clans</div>
        </div>
        <div className="stat-card">
          <div className="label">Average TH</div>
          <div className="value">{avgTh ? avgTh.toFixed(1) : "—"}</div>
          <div className="sub">Family average</div>
        </div>
        <div className="stat-card">
          <div className="label">Current War</div>
          {warring?.war ? (
            <>
              <div className="value" style={{ color: "var(--gold)" }}>
                {warring.war.clan?.stars ?? 0}-{warring.war.opponent?.stars ?? 0}
              </div>
              <div className="sub">
                {warring.clan?.name ?? warring.cfg.name} ·{" "}
                {warring.war.state === "inWar" ? "In War" : "Preparation"}
              </div>
            </>
          ) : (
            <>
              <div className="value" style={{ color: "var(--text-3)" }}>
                —
              </div>
              <div className="sub">Tidak sedang war</div>
            </>
          )}
        </div>
        <div className="stat-card">
          <div className="label">Raid Weekend</div>
          {raiding ? (
            <>
              <div className="value" style={{ color: "var(--green)" }}>
                Active
              </div>
              <div className="sub">
                {raidLeft ? `Ends in ${raidLeft}` : raiding.cfg.name}
              </div>
            </>
          ) : (
            <>
              <div className="value" style={{ color: "var(--text-3)" }}>
                Idle
              </div>
              <div className="sub">Tidak ada raid aktif</div>
            </>
          )}
        </div>
      </div>

      <div className="section-title">
        <h2>Active Clans</h2>
        <span className="badge badge-red">{bundles.length} Clans</span>
      </div>

      {bundles.length === 0 ? (
        <div className="card">
          <p className="empty-state">
            Belum ada clan. Tambahkan clan ke tabel <code>clans</code> di
            Supabase.
          </p>
        </div>
      ) : (
        <div className="clan-cards">
          {bundles.map((b) => {
            const league = b.clan?.warLeague?.name;
            const tone = leagueTone(league);
            const members = b.clan?.members ?? b.clan?.memberList?.length ?? 0;
            const pct = Math.min(100, Math.round((members / 50) * 100));
            const logo = clanBadge(b);
            return (
              <Link
                key={b.cfg.id}
                href="/clans"
                className="clan-card"
                style={{ "--cc": tone.color } as React.CSSProperties}
              >
                <div className="clan-card-top">
                  <div className={`clan-card-badge${logo ? " img" : ""}`}>
                    {logo ? (
                      <Image src={logo} alt={`logo ${b.cfg.name}`} width={44} height={44} />
                    ) : (
                      initials(b.cfg.name)
                    )}
                  </div>
                  <div>
                    <div className="clan-card-name">{b.cfg.name}</div>
                    <div className="clan-card-tag">#{normalizeTag(b.cfg.tag)}</div>
                  </div>
                </div>
                <div className="clan-card-meta">
                  <span className={`badge ${tone.badge}`}>{league ?? "No league"}</span>
                  <span className="clan-card-members">{members} players</span>
                </div>
                <div className="clan-card-bar">
                  <div style={{ width: `${pct}%` }} />
                </div>
                <div className="clan-card-status">
                  <span className={`badge ${members >= 45 ? "badge-green" : "badge-gold"}`}>
                    {members}/50 members
                  </span>
                  {!b.clan && <span className="badge badge-gray">API offline</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
