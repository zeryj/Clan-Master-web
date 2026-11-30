"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import ClanCwlList from "@/containers/ClanCwlList";
import CwlMemberPopup from "@/containers/CwlMemberPopup";
import CwlPublicList from "@/containers/CwlPublicList";
import CwlStats from "@/containers/CwlStats";
import { useCwlMembers } from "@/hook/useSupabase";
import type { ClanConfig } from "@/lib/clanData";
import { type APIClanMember, normalizeTag } from "@/lib/type";

interface Props {
  clans: ClanConfig[];
  isAdmin: boolean;
  /** Roster tiap clan (kunci: tag tanpa #). Hanya diisi saat admin. */
  membersByClan: Record<string, APIClanMember[]>;
}

export default function CwlDashboard({ clans, isAdmin, membersByClan }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<string>(clans[0] ? normalizeTag(clans[0].tag) : "");
  const [loginOpen, setLoginOpen] = useState(false);
  const [addClanOpen, setAddClanOpen] = useState(false);
  const [rosterOpen, setRosterOpen] = useState(false);

  const selectedClan = clans.find((c) => normalizeTag(c.tag) === selected) ?? clans[0];
  const selectedKey = selectedClan ? normalizeTag(selectedClan.tag) : "";

  const { data: cwlMembers = [] } = useCwlMembers(isAdmin ? selectedClan?.tag : undefined);
  const candidates = useMemo(() => {
    // Pemain dari semua clan yang terhubung (tanpa duplikat), kecuali yang sudah ada di CWL clan terpilih.
    const already = new Set(cwlMembers.map((m) => normalizeTag(m.tag)));
    const seen = new Set<string>();
    const out: APIClanMember[] = [];
    for (const m of Object.values(membersByClan).flat()) {
      const key = normalizeTag(m.tag);
      if (seen.has(key) || already.has(key)) continue;
      seen.add(key);
      out.push(m);
    }
    return out;
  }, [membersByClan, cwlMembers]);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  // Tampilan publik: satu daftar peserta gabungan, clan tidak ditampilkan.
  if (!isAdmin) {
    return (
      <>
        <CwlPublicList onAdminClick={() => setLoginOpen(true)} />
        {loginOpen && (
          <LoginModal
            onClose={() => setLoginOpen(false)}
            onSuccess={() => {
              setLoginOpen(false);
              router.refresh();
            }}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div className="section-title">
        <h2>Peserta CWL</h2>
        <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span className="badge badge-green">Mode admin</span>
          <button type="button" className="btn btn-ghost" onClick={logout}>
            Keluar
          </button>
        </span>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h2>Kelola CWL</h2>
          <span className="badge badge-gray">{clans.length} clan</span>
        </div>
        <div style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <div className="muted" style={{ fontSize: "0.8rem", fontWeight: 600, marginBottom: 8 }}>
              1. Pilih clan
            </div>
            <div className="round-tabs" style={{ marginBottom: 0 }}>
              {clans.map((c) => {
                const key = normalizeTag(c.tag);
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`round-tab${key === selectedKey ? " active" : ""}`}
                    onClick={() => setSelected(key)}
                  >
                    {c.name}
                  </button>
                );
              })}
              <button type="button" className="round-tab" onClick={() => setAddClanOpen(true)}>
                + Tambah clan
              </button>
            </div>
          </div>

          <div>
            <div className="muted" style={{ fontSize: "0.8rem", fontWeight: 600, marginBottom: 8 }}>
              2. Pilih roster
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setRosterOpen(true)}
              disabled={!selectedClan}
            >
              Tambah pemain ke {selectedClan?.name ?? "clan"}
            </button>
            {selectedClan && candidates.length === 0 && Object.keys(membersByClan).length > 0 && (
              <span className="muted" style={{ fontSize: "0.8rem", marginLeft: 12 }}>
                Semua pemain dari clan yang terhubung sudah terdaftar.
              </span>
            )}
          </div>
        </div>
      </div>

      {clans.length === 0 ? (
        <div className="card">
          <p className="empty-state">Belum ada clan. Klik “+ Tambah clan” untuk menambahkan.</p>
          <div style={{ textAlign: "center", paddingBottom: 20 }}>
            <button type="button" className="btn btn-primary" onClick={() => setAddClanOpen(true)}>
              + Tambah clan
            </button>
          </div>
        </div>
      ) : (
        <>
          <CwlStats members={cwlMembers} />
          <div className="stack">
            {selectedClan && (
              <ClanCwlList key={selectedClan.id} tag={selectedClan.tag} name={selectedClan.name} page="admin" />
            )}
          </div>
        </>
      )}

      {addClanOpen && (
        <AddClanModal
          onClose={() => setAddClanOpen(false)}
          onAdded={(tag) => {
            setAddClanOpen(false);
            setSelected(normalizeTag(tag));
            router.refresh();
          }}
        />
      )}

      {selectedClan && (
        <CwlMemberPopup
          // members={candidates}
          clanTag={selectedClan.tag}
          open={rosterOpen}
          onClose={() => setRosterOpen(false)}
        />
      )}
    </>
  );
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="modal-overlay open"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={() => {}}
    >
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Tutup">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

const fieldStyle = { width: "100%", flex: "none", height: 42, borderRadius: 10 } as const;

function LoginModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!password) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Gagal masuk.");
        return;
      }
      onSuccess();
    } catch {
      setError("Tidak bisa terhubung ke server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell title="Masuk sebagai admin" onClose={onClose}>
      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label className="muted" style={{ fontSize: "0.8rem" }} htmlFor="admin-password">
          Password admin
        </label>
        <input
          id="admin-password"
          ref={inputRef}
          type="password"
          className="search-input"
          style={fieldStyle}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        {error && (
          <div className="alert" style={{ marginBottom: 0 }} role="alert">
            {error}
          </div>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy || !password} style={{ justifyContent: "center" }}>
          {busy ? "Memeriksa..." : "Masuk"}
        </button>
      </form>
    </ModalShell>
  );
}

function AddClanModal({ onClose, onAdded }: { onClose: () => void; onAdded: (tag: string) => void }) {
  const [tag, setTag] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!tag.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/clans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Gagal menambahkan clan.");
        return;
      }
      onAdded(json.clan?.tag ?? tag);
    } catch {
      setError("Tidak bisa terhubung ke server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell title="Tambah clan" onClose={onClose}>
      <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label className="muted" style={{ fontSize: "0.8rem" }} htmlFor="clan-tag">
          Tag clan (nama dan logo diambil otomatis)
        </label>
        <input
          id="clan-tag"
          className="search-input"
          style={fieldStyle}
          placeholder="#2G0LCRUGJ"
          value={tag}
          onChange={(e) => setTag(e.target.value.toUpperCase())}
          autoComplete="off"
        />
        {error && (
          <div className="alert" style={{ marginBottom: 0 }} role="alert">
            {error}
          </div>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy || !tag.trim()} style={{ justifyContent: "center" }}>
          {busy ? "Menambahkan..." : "Tambah clan"}
        </button>
      </form>
    </ModalShell>
  );
}
