"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { FaTrash } from "react-icons/fa";
import { useCwlMemberSearch } from "@/hook/cwl";
import { useCwlMembers, useDeleteCwlMember } from "@/hook/useSupabase";
import { normalizeTag } from "@/lib/type";

interface ClanCwlListProps {
  id?: number;
  tag?: string;
  name?: string;
  page: "admin" | "member";
}

export default function ClanCwlList({ tag, name, page }: ClanCwlListProps) {
  const queryClient = useQueryClient();
  const { data: cwlMembers = [], isLoading } = useCwlMembers(tag);
  const deleteMutation = useDeleteCwlMember(tag);

  // Tetap dengarkan custom event "cwl-updated" jika ada komponen lain yang menambah member
  useEffect(() => {
    const handleCwlUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<{ clanTag?: string }>;
      if (
        !customEvent.detail?.clanTag ||
        !tag ||
        normalizeTag(customEvent.detail.clanTag) === normalizeTag(tag)
      ) {
        queryClient.invalidateQueries({ queryKey: ["cwl-members", tag] });
      }
    };

    window.addEventListener("cwl-updated", handleCwlUpdated);
    return () => window.removeEventListener("cwl-updated", handleCwlUpdated);
  }, [tag, queryClient]);

  const { searchTerm, setSearchTerm, filteredMembers } =
    useCwlMemberSearch(cwlMembers);

  return (
    <div className="card">
      <div className="card-header">
        <h2>{name ? `Peserta CWL · ${name}` : "Peserta CWL"}</h2>
        <span className="badge badge-gold">{filteredMembers.length} players</span>
      </div>

      <div className="filters" style={{ padding: "12px 18px 0", marginBottom: 0 }}>
        <input
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search player..."
          aria-label="Cari peserta CWL"
        />
        {searchTerm && (
          <button type="button" className="filter-btn" onClick={() => setSearchTerm("")}>
            Reset
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="empty-state">Memuat peserta CWL...</p>
      ) : filteredMembers.length > 0 ? (
        <div style={{ overflowX: "auto" }}>
          <table className="player-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Player</th>
                <th>TH</th>
                {page === "admin" && <th className="num">Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {filteredMembers.map((member, i) => {
                const isDeleting =
                  deleteMutation.isPending && deleteMutation.variables === member.tag;
                const th = (member as { townHallLevel?: number }).townHallLevel;
                return (
                  <tr key={member.tag} className="static">
                    <td>
                      <span className={`rank-num ${i < 3 ? "top" : ""}`}>{i + 1}</span>
                    </td>
                    <td>
                      <span className="player-name">{member.name || "Tanpa Nama"}</span>
                      <span className="sub">{member.tag}</span>
                    </td>
                    <td>
                      {th ? (
                        <span className={`th-badge ${th >= 16 ? "high" : ""}`}>{th}</span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    {page === "admin" && (
                      <td className="num">
                        <button
                          type="button"
                          className="btn btn-danger"
                          style={{ padding: "6px 10px" }}
                          onClick={() => deleteMutation.mutate(member.tag)}
                          disabled={isDeleting}
                          title="Hapus dari CWL"
                          aria-label={`Hapus ${member.name} dari CWL`}
                        >
                          <FaTrash size={12} />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty-state">
          {searchTerm
            ? `Tidak ada member CWL yang cocok dengan "${searchTerm}".`
            : "Belum ada member CWL."}
        </p>
      )}
    </div>
  );
}
