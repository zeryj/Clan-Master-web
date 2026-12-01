"use client";
import { useEffect, useMemo, useRef, useId, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";

type Candidate = {
  name: string;
  tag: string;
  townHallLevel: number;
  role?: string;
  expLevel?: number;
  trophies?: number;
};

type Mode = "clan" | "tag";

export default function CwlMemberPopup({ clanTag, open, onClose, onSuccess }: { clanTag: string; open: boolean; onClose: () => void; onSuccess?: () => void }) {
  const [mode, setMode] = useState<Mode>("clan");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loadingClan, setLoadingClan] = useState(false);
  const [clanError, setClanError] = useState("");
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [th, setTh] = useState("18");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [playerLoaded, setPlayerLoaded] = useState(false);
  const queryClient = useQueryClient();
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();

  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const firstFocusable = dialog?.querySelector<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    );
    firstFocusable?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ));
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !clanTag) return;
    let cancelled = false;
    setLoadingClan(true);
    setClanError("");
    setSelectedTags([]);
    fetch(`/api/clan-members?clanTag=${encodeURIComponent(clanTag)}`)
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Gagal memuat anggota clan.");
        return json;
      })
      .then((json) => {
        if (!cancelled) setCandidates(Array.isArray(json.members) ? json.members : []);
      })
      .catch((err) => {
        if (!cancelled) setClanError(err instanceof Error ? err.message : "Gagal memuat anggota clan.");
      })
      .finally(() => { if (!cancelled) setLoadingClan(false); });
    return () => { cancelled = true; };
  }, [open, clanTag]);

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    if (!q) return candidates;
    const clean = q.replace(/^#/, "");
    return candidates.filter((player) =>
      player.name.toLocaleLowerCase().includes(q) ||
      player.tag.toLocaleLowerCase().replace(/^#/, "").includes(clean),
    );
  }, [candidates, search]);

  function toggleCandidate(playerTag: string) {
    setSelectedTags((current) => current.includes(playerTag)
      ? current.filter((item) => item !== playerTag)
      : [...current, playerTag]);
  }

  async function saveMembers(members: Candidate[]): Promise<boolean> {
    if (!members.length) return false;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/cwl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clanTag, members }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan pemain.");
      setSelectedTags([]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["cwl-members"] }),
        queryClient.invalidateQueries({ queryKey: ["cwl-player-search"] }),
      ]);
      onClose();
      onSuccess?.();
      window.dispatchEvent(new CustomEvent("cwl-updated", { detail: { clanTag } }));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pemain.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function lookupPlayer() {
    if (!tag.trim()) { setError("Masukkan Player Tag terlebih dahulu."); return; }
    setLookingUp(true); setError(""); setPlayerLoaded(false);
    try {
      const res = await fetch(`/api/players?tag=${encodeURIComponent(tag.trim())}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal mengambil data pemain.");
      setName(json.name ?? "");
      setTag(json.tag ?? tag.trim().toUpperCase());
      setTh(String(json.townHallLevel || 1));
      setPlayerLoaded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengambil data pemain.");
    } finally { setLookingUp(false); }
  }

  async function saveManual(e: FormEvent) {
    e.preventDefault();
    if (!playerLoaded) {
      setError("Ambil data pemain berdasarkan Player Tag terlebih dahulu.");
      return;
    }
    const saved = await saveMembers([{
      name: name.trim(), tag: tag.trim().toUpperCase(), townHallLevel: Number(th),
      role: "member", expLevel: 0, trophies: 0,
    }]);
    if (saved) { setName(""); setTag(""); setTh("18"); setPlayerLoaded(false); }
  }

  if (!open) return null;
  return <div className="modal-overlay open" onClick={onClose}>
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      className="modal"
      style={{ maxWidth: 560, maxHeight: "88vh", overflowY: "auto" }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="modal-header"><h2 id={titleId}>Tambah pemain CWL</h2><button type="button" className="modal-close" onClick={onClose} aria-label="Tutup">×</button></div>
      <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <p className="muted" style={{ fontSize: ".82rem", margin: 0 }}>Pilih pemain dari anggota clan yang terhubung, atau tambahkan pemain lain menggunakan Player Tag.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" aria-pressed={mode === "clan"} className={`btn ${mode === "clan" ? "btn-primary" : "btn-ghost"}`} onClick={() => { setMode("clan"); setError(""); }}>Pilih dari anggota clan</button>
          <button type="button" aria-pressed={mode === "tag"} className={`btn ${mode === "tag" ? "btn-primary" : "btn-ghost"}`} onClick={() => { setMode("tag"); setError(""); }}>Add by Player Tag</button>
        </div>

        {mode === "clan" ? <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label htmlFor="cwl-member-search">Cari anggota clan</label>
          <input id="cwl-member-search" className="search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau Player Tag..." />
          {loadingClan ? <p className="empty-state" role="status">Memuat anggota clan...</p> : clanError ? <div className="alert" role="alert">{clanError}</div> : candidates.length === 0 ? <p className="empty-state">Tidak ada data anggota dari API untuk clan ini. Gunakan Add by Player Tag.</p> : filteredCandidates.length === 0 ? <p className="empty-state">Pemain tidak ditemukan.</p> : <div style={{ display: "grid", gap: 7, maxHeight: 340, overflowY: "auto" }} aria-label="Daftar anggota clan">
            {filteredCandidates.map((player) => {
              const checked = selectedTags.includes(player.tag);
              return <label key={player.tag} style={{ display: "flex", alignItems: "center", gap: 10, border: `1px solid ${checked ? "var(--red)" : "var(--border)"}`, background: checked ? "var(--surface-2)" : "transparent", borderRadius: 10, padding: "10px 12px", cursor: "pointer" }}>
                <input type="checkbox" checked={checked} onChange={() => toggleCandidate(player.tag)} />
                <span style={{ minWidth: 0, flex: 1 }}><strong style={{ display: "block" }}>{player.name}</strong><span className="muted" style={{ fontSize: ".76rem" }}>{player.tag}</span></span>
                <span className="badge badge-gold">TH {player.townHallLevel}</span>
              </label>;
            })}
          </div>}
          <button type="button" className="btn btn-primary" disabled={saving || loadingClan || selectedTags.length === 0} onClick={() => saveMembers(candidates.filter((player) => selectedTags.includes(player.tag)))}>
            {saving ? "Menyimpan..." : `Tambahkan ${selectedTags.length || ""} pemain terpilih`}
          </button>
        </div> : <form onSubmit={saveManual} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <label htmlFor="cwl-player-tag">Player Tag</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input id="cwl-player-tag" className="search-input" style={{ flex: 1, minWidth: 0 }} value={tag} onChange={(e) => { setTag(e.target.value.toUpperCase()); setPlayerLoaded(false); }} placeholder="#2P0ABC123" required />
            <button type="button" className="btn btn-ghost" onClick={lookupPlayer} disabled={lookingUp || !tag.trim()}>{lookingUp ? "Mencari..." : "Ambil data"}</button>
          </div>
          {playerLoaded && <p className="muted" style={{ color: "var(--green, #22c55e)", fontSize: ".78rem", margin: 0 }}>Data pemain berhasil ditemukan dari Player Tag.</p>}
          <label htmlFor="cwl-player-name">Nama pemain</label><input id="cwl-player-name" className="search-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama pemain" required />
          <label htmlFor="cwl-player-th">Town Hall</label><select id="cwl-player-th" className="search-input" value={th} onChange={(e) => setTh(e.target.value)}>{Array.from({ length: 18 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>TH {n}</option>)}</select>
          <button type="submit" className="btn btn-primary" disabled={saving || !playerLoaded || !name.trim() || !tag.trim()}>{saving ? "Menyimpan..." : "Simpan pemain"}</button>
        </form>}
        {error && <div className="alert" role="alert">{error}</div>}
      </div>
    </div>
  </div>;
}
