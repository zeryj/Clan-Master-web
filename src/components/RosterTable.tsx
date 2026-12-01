"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import type { APIClanMember } from "@/lib/type";
import { normalizeTag } from "@/lib/type";

type RoleFilter = "all" | "starter" | "sub";

const ROLE_LABEL: Record<string, string> = {
  leader: "Leader",
  coLeader: "Co-Leader",
  admin: "Elder",
  member: "Member",
};

interface Props {
  members: APIClanMember[];
  /** Tag (tanpa #) member yang terdaftar di daftar CWL clan ini. */
  cwlTags: string[];
  clanName: string;
}

export default function RosterTable({ members, cwlTags, clanName }: Props) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<RoleFilter>("all");
  const [byTrophies, setByTrophies] = useState(false);
  const [selected, setSelected] = useState<APIClanMember | null>(null);

  const starters = useMemo(() => new Set(cwlTags.map((t) => normalizeTag(t))), [cwlTags]);
  const isStarter = (m: APIClanMember) => starters.has(normalizeTag(m.tag));

  const list = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, "");
    let out = members.filter((m) => {
      if (filter === "starter" && !isStarter(m)) return false;
      if (filter === "sub" && isStarter(m)) return false;
      if (q && !m.name.toLowerCase().includes(q) && !normalizeTag(m.tag).toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    if (byTrophies) out = [...out].sort((a, b) => (b.trophies ?? 0) - (a.trophies ?? 0));
    return out;
    // biome-ignore lint/correctness/useExhaustiveDependencies: isStarter bergantung pada `starters`
  }, [members, query, filter, byTrophies, starters]);

  return (
    <>
      <div className="filters">
        <input
          className="search-input"
          placeholder="Search player..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Cari pemain"
        />
        {(["all", "starter", "sub"] as const).map((f) => (
          <button
            key={f}
            type="button"
            className={`filter-btn${filter === f ? " active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f === "all" ? "All" : f === "starter" ? "Starter" : "Sub"}
          </button>
        ))}
        <button
          type="button"
          className={`filter-btn${byTrophies ? " active" : ""}`}
          onClick={() => setByTrophies((v) => !v)}
          aria-pressed={byTrophies}
        >
          🏆 Trophies
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>{clanName}</h2>
          <span className="badge badge-red">{list.length} players</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="player-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Player</th>
                <th scope="col">TH</th>
                <th scope="col">Role</th>
                <th scope="col" className="hide-mobile">League</th>
                <th scope="col" className="num">Trophies</th>
              </tr>
            </thead>
            <tbody>
              {list.map((m, i) => {
                const starter = isStarter(m);
                return (
                  <tr key={m.tag}>
                    <td>
                      <span className={`rank-num ${i < 3 ? "top" : ""}`}>{i + 1}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="player-row-trigger"
                        onClick={() => setSelected(m)}
                        aria-haspopup="dialog"
                        aria-label={`Lihat detail ${m.name || "pemain"} ${m.tag}`}
                      >
                        <span className="player-name">{m.name || "Tanpa Nama"}</span>
                        <span className="sub">{m.tag}</span>
                      </button>
                    </td>
                    <td>
                      <span className={`th-badge ${m.townHallLevel >= 16 ? "high" : ""}`}>
                        {m.townHallLevel}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${starter ? "badge-red" : "badge-gray"}`}>
                        {starter ? "STARTER" : "SUB"}
                      </span>
                    </td>
                    <td className="hide-mobile">
                      <span className="player-name">
                        {m.leagueTier?.iconUrls?.small && (
                          <Image
                            src={m.leagueTier.iconUrls.small}
                            alt=""
                            width={22}
                            height={22}
                            className="tier-icon"
                            style={{ width: 22, height: 22 }}
                          />
                        )}
                        <span className="badge badge-gold">{m.leagueTier?.name ?? "Unranked"}</span>
                      </span>
                    </td>
                    <td className="num gold" style={{ fontWeight: 700 }}>
                      {(m.trophies ?? 0).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {list.length === 0 && (
            <p className="empty-state">
              {query ? `Tidak ada pemain yang cocok dengan "${query}".` : "Tidak ada pemain untuk filter ini."}
            </p>
          )}
        </div>
      </div>

      <div
        className={`modal-overlay${selected ? " open" : ""}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) setSelected(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setSelected(null);
        }}
        aria-hidden={!selected}
      >
        {selected && (
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="roster-player-modal-title">
            <div className="modal-header">
              <h2 id="roster-player-modal-title">{selected.name}</h2>
              <button type="button" className="modal-close" onClick={() => setSelected(null)} aria-label="Tutup">
                ×
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 16 }}>
                <span
                  className="th-badge high"
                  style={{ width: 40, height: 40, fontSize: "0.9rem" }}
                >
                  {selected.townHallLevel}
                </span>
                <div>
                  <div style={{ fontWeight: 700 }}>{selected.leagueTier?.name ?? "Unranked"}</div>
                  <div style={{ fontSize: "0.8rem", color: "var(--text-3)" }}>{selected.tag}</div>
                </div>
                <span
                  className={`badge ${isStarter(selected) ? "badge-red" : "badge-gray"}`}
                  style={{ marginLeft: "auto" }}
                >
                  {isStarter(selected) ? "STARTER" : "SUB"}
                </span>
              </div>
              <div className="stats-grid">
                <div className="stat-box">
                  <div className="sval">{(selected.trophies ?? 0).toLocaleString()}</div>
                  <div className="slabel">Trophies</div>
                </div>
                <div className="stat-box">
                  <div className="sval">{(selected.donations ?? 0).toLocaleString()}</div>
                  <div className="slabel">Donations</div>
                </div>
                <div className="stat-box">
                  <div className="sval">{(selected.donationsReceived ?? 0).toLocaleString()}</div>
                  <div className="slabel">Received</div>
                </div>
                <div className="stat-box">
                  <div className="sval">{ROLE_LABEL[selected.role ?? "member"] ?? selected.role}</div>
                  <div className="slabel">Clan Role</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
