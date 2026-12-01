"use client";

import { useMemo } from "react";
import CwlStats from "@/containers/CwlStats";
import { useCwlMemberSearch } from "@/hook/cwl";
import { useCwlMembers } from "@/hook/useSupabase";
import { type APIClanMember, normalizeTag } from "@/lib/type";

interface Props {
  onAdminClick: () => void;
}

/**
 * Tampilan publik CWL Tracker: satu daftar peserta gabungan tanpa menampilkan clan
 * (clan ditambahkan oleh admin, peserta sudah paham clan mereka masing-masing).
 */
export default function CwlPublicList({ onAdminClick }: Props) {
  const { data = [], isLoading, isError } = useCwlMembers();

  // Gabungkan semua clan, hapus duplikat tag, urutkan TH tertinggi lalu nama.
  const members = useMemo(() => {
    const seen = new Set<string>();
    const out: APIClanMember[] = [];
    for (const m of data) {
      const key = normalizeTag(m.tag);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(m);
    }
    return out.sort(
      (a, b) =>
        (b.townHallLevel ?? 0) - (a.townHallLevel ?? 0) ||
        (a.name ?? "").localeCompare(b.name ?? ""),
    );
  }, [data]);

  const { searchTerm, setSearchTerm, filteredMembers } =
    useCwlMemberSearch(members);

  return (
    <>
      <CwlStats members={members} />

      <div className="card">
        <div className="card-header">
          <h2>Daftar Peserta</h2>
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="badge badge-gold">Diurutkan TH</span>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onAdminClick}
            >
              🔒 Admin
            </button>
          </span>
        </div>

        <div
          className="filters"
          style={{ padding: "12px 18px 0", marginBottom: 0 }}
        >
          <input
            className="search-input"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Cari pemain atau tag..."
            aria-label="Cari peserta CWL"
          />
          {searchTerm && (
            <button
              type="button"
              className="filter-btn"
              onClick={() => setSearchTerm("")}
            >
              Reset
            </button>
          )}
        </div>

        {isLoading ? (
          <p className="empty-state">Memuat peserta CWL...</p>
        ) : isError ? (
          <p className="empty-state">
            Gagal memuat peserta CWL. Coba muat ulang halaman.
          </p>
        ) : filteredMembers.length > 0 ? (
          <div style={{ overflowX: "auto" }}>
            <table className="player-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Player</th>
                  <th>TH</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m, i) => {
                  const th = m.townHallLevel;
                  return (
                    <tr key={normalizeTag(m.tag)} className="static">
                      <td>
                        <span
                          className={`rank-num ${i < 3 && !searchTerm ? "top" : ""}`}
                        >
                          {i + 1}
                        </span>
                      </td>
                      <td>
                        <span className="player-name">
                          {m.name || "Tanpa Nama"}
                        </span>
                        <span className="sub">{m.tag}</span>
                      </td>
                      <td>
                        {th ? (
                          <span
                            className={`th-badge ${th >= 16 ? "high" : ""}`}
                          >
                            {th}
                          </span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">
            {searchTerm
              ? `Tidak ada peserta yang cocok dengan "${searchTerm}".`
              : "Belum ada peserta CWL."}
          </p>
        )}
      </div>
    </>
  );
}
