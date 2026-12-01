"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import CwlRosterPanel from "@/containers/CwlRosterPanel";
import { AddClanModal, LoginModal } from "@/containers/AdminModals";
import { useCwlMembers } from "@/hook/useSupabase";
import type { APIClanMember } from "@/lib/type";
import type { ClanConfig } from "@/lib/clanData";
import { initials } from "@/lib/clanData";
import Link from "next/link"
import { GoArrowUpRight } from "react-icons/go";
function ClanCard({ clan, active, isAdmin, onClick }: { clan: ClanConfig; active: boolean; isAdmin: boolean; onClick: () => void }) {
  const { data = [], isLoading } = useCwlMembers(clan.tag);
  // Pengunjung hanya melihat clan yang sudah memiliki peserta CWL. Admin tetap
  // dapat melihat clan kosong agar bisa mulai mengisi roster-nya.
  if (!isLoading && data.length === 0 && !isAdmin) return null;
  return (
    <button type="button" className="clan-card" onClick={onClick} aria-pressed={active}
      style={{ borderColor: active ? "var(--red)" : undefined }}>
      <div className="clan-card-top">
        <div className={`clan-card-badge${clan.logo ? " img" : ""}`}>
          {clan.logo ? <Image src={clan.logo} alt={`Logo ${clan.name}`} width={44} height={44} /> : initials(clan.name)}
        </div>
        <div style={{ textAlign: "left" }}>
          <div className="clan-card-name">{clan.name}</div>
          <div className="clan-card-tag">{clan.tag ? `#${clan.tag.replace(/^#/, "")}` : "Clan CWL"}</div>
        </div>
      </div>
      <div className="clan-card-meta">
        <span className="badge badge-gold">CWL Roster</span>
        <span className="clan-card-members">{data.length} pemain</span>
      </div>
      <div className="flex justify-between items-center">
        <Link rel="stylesheet" className="btn btn-ghost !px-2 !py-1 !text-[12px]" href={`https://link.clashofclans.com/en?action=OpenClanProfile&tag=%23${encodeURIComponent(clan.tag)}`}>
          <GoArrowUpRight/><span className="">In Game</span>
        </Link>
        <div className="clan-card-status"><span className={`badge ${active ? "badge-green" : "badge-gray"}`}>{active ? "Dipilih" : "Lihat roster"}</span></div>
      </div>
    </button>
  );
}

function SelectedRosterPanel({ clan, isAdmin }: { clan: ClanConfig; isAdmin: boolean }) {
  const { data = [], isLoading } = useCwlMembers(clan.tag);
  // Roster kosong tidak ditampilkan kepada pengunjung. Admin tetap mendapat
  // panel agar dapat menambahkan peserta pertama.
  if (!isAdmin && !isLoading && data.length === 0) return null;
  if (!isAdmin && isLoading) return null;
  return <CwlRosterPanel key={clan.id} clanTag={clan.tag} clanName={clan.name} isAdmin={isAdmin} />;
}

export default function ClansRoster({ clans, isAdmin: initialAdmin }: { clans: ClanConfig[]; isAdmin: boolean }) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<number | null>(clans[0]?.id ?? null);
  const [isAdmin, setIsAdmin] = useState(initialAdmin);
  const [loginOpen, setLoginOpen] = useState(false);
  const [addClanOpen, setAddClanOpen] = useState(false);
  const [playerSearch, setPlayerSearch] = useState("");
  const selected = clans.find((clan) => clan.id === selectedId) ?? null;
  const normalizedSearch = playerSearch.trim().toLocaleLowerCase();
  const { data: allCwlMembers = [], isFetching: isSearchingPlayers, isError: playerSearchError } = useQuery<APIClanMember[]>({
    queryKey: ["cwl-player-search"],
    queryFn: async () => {
      const response = await fetch("/api/cwl");
      if (!response.ok) throw new Error("Gagal mencari pemain CWL");
      const result = await response.json();
      return Array.isArray(result) ? result : [];
    },
    enabled: normalizedSearch.length >= 2,
    staleTime: 30_000,
  });
  const playerResults = useMemo(() => {
    if (normalizedSearch.length < 2) return [];
    const cleanSearch = normalizedSearch.replace(/^#/, "");
    return allCwlMembers.filter((member) => {
      const name = (member.name ?? "").toLocaleLowerCase();
      const tag = (member.tag ?? "").toLocaleLowerCase().replace(/^#/, "");
      return name.includes(normalizedSearch) || tag.includes(cleanSearch);
    }).slice(0, 30);
  }, [allCwlMembers, normalizedSearch]);

  return <>
    <div className="page-header">
      <h1>Clan Roster</h1>
      <p>Pilih clan untuk melihat daftar pemain CWL yang didaftarkan admin</p>
    </div>
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header">
        <h2>Cari Player CWL</h2>
        <span className="badge badge-gold">Semua clan</span>
      </div>
      <div style={{ padding: "0 18px 14px" }}>
        <input
          className="search-input"
          value={playerSearch}
          onChange={(event) => setPlayerSearch(event.target.value)}
          placeholder="Ketik nama player atau tag..."
          aria-label="Cari pemain di seluruh roster clan"
        />
        <p className="muted" style={{ fontSize: ".78rem", margin: "7px 0 0" }}>
          Cari minimal 2 karakter untuk menemukan roster clan tempat pemain didaftarkan oleh admin.
        </p>
        {normalizedSearch.length >= 2 && (
          <div style={{ marginTop: 12 }}>
            {isSearchingPlayers ? (
              <p className="empty-state">Mencari pemain...</p>
            ) : playerSearchError ? (
              <p className="empty-state">Pencarian gagal. Silakan coba lagi.</p>
            ) : playerResults.length > 0 ? (
              <div style={{ display: "grid", gap: 8 }}>
                {playerResults.map((member) => {
                  const memberClan = clans.find((clan) =>
                    member.clanTag && clan.tag.replace(/^#/, "").toUpperCase() === member.clanTag.replace(/^#/, "").toUpperCase()
                  );
                  return (
                    <button
                      type="button"
                      key={`${member.tag}-${member.clanName ?? ""}`}
                      className="player-search-result"
                      onClick={() => {
                        if (memberClan) {
                          setSelectedId(memberClan.id);
                          setPlayerSearch("");
                        }
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid var(--border)",
                        borderRadius: 10,
                        background: "var(--surface-2)",
                        color: "inherit",
                        textAlign: "left",
                        cursor: memberClan ? "pointer" : "default",
                      }}
                    >
                      <span style={{ minWidth: 0 }}>
                        <strong style={{ display: "block" }}>{member.name || "Tanpa Nama"}</strong>
                        <span className="muted" style={{ fontSize: ".78rem" }}>{member.tag}</span>
                      </span>
                      <span style={{ textAlign: "right", flexShrink: 0 }}>
                        <strong style={{ display: "block", fontSize: ".82rem" }}>{member.clanName || "Clan tidak diketahui"}</strong>
                        <span className="muted" style={{ fontSize: ".75rem" }}>{memberClan ? "Buka roster clan →" : "Clan tidak ditemukan"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="empty-state">Pemain tidak ditemukan di roster CWL mana pun.</p>
            )}
          </div>
        )}
      </div>
    </div>
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header">
        <h2>Daftar Clan</h2>
        {isAdmin ? <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className="badge badge-green">Mode admin</span>
          <button className="btn btn-primary" type="button" onClick={() => setAddClanOpen(true)}>+ Tambah clan</button>
          <button className="btn btn-ghost" type="button" onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); setIsAdmin(false); router.refresh(); }}>Keluar</button>
        </div> : <button className="btn btn-ghost" type="button" onClick={() => setLoginOpen(true)}>🔒 Kelola roster</button>}
      </div>
      {clans.length ? <div className="clan-cards" style={{ padding: 16 }}>
        {clans.map((clan) => <ClanCard key={clan.id} clan={clan} active={selectedId === clan.id} isAdmin={isAdmin} onClick={() => setSelectedId(clan.id)} />)}
      </div> : <p className="empty-state">Belum ada clan. Admin dapat menambahkan clan terlebih dahulu.</p>}
    </div>
    {selected && <SelectedRosterPanel clan={selected} isAdmin={isAdmin} />}
    {loginOpen && <LoginModal onClose={() => setLoginOpen(false)} onSuccess={() => { setLoginOpen(false); setIsAdmin(true); router.refresh(); }} />}
    {addClanOpen && <AddClanModal onClose={() => setAddClanOpen(false)} onAdded={() => { setAddClanOpen(false); router.refresh(); }} />}
  </>;
}