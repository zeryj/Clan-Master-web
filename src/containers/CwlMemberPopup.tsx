"use client";
import { APIClanMember } from "@/lib/type";
import { useState, type FormEvent } from "react";

export default function CwlMemberPopup({ members, clanTag, open, onClose, onSuccess }: {members:APIClanMember[], clanTag: string; open: boolean; onClose: () => void; onSuccess?: () => void }) {
  const [name, setName] = useState("");
  const [tag, setTag] = useState("");
  const [th, setTh] = useState("18");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function save(e: FormEvent) {
    e.preventDefault(); setSaving(true); setError("");
    try {
      const res = await fetch("/api/cwl", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clanTag, members: [{ name: name.trim(), tag: tag.trim().toUpperCase(), townHallLevel: Number(th), role: "member", expLevel: 0, trophies: 0 }] }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan pemain.");
      setName(""); setTag(""); setTh("18"); onClose(); onSuccess?.();
      window.dispatchEvent(new CustomEvent("cwl-updated", { detail: { clanTag } }));
    } catch (err) { setError(err instanceof Error ? err.message : "Gagal menyimpan pemain."); }
    finally { setSaving(false); }
  }
  if (!open) return null;
  return <div role="dialog" aria-modal="true" className="modal-overlay open" onClick={onClose}>
    <div role="document" className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
      <div className="modal-header"><h2>Tambah pemain CWL</h2><button type="button" className="modal-close" onClick={onClose} aria-label="Tutup">×</button></div>
      <form className="modal-body" onSubmit={save} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <p className="muted" style={{ fontSize: ".82rem", margin: 0 }}>Data pemain dimasukkan admin secara manual, tidak diambil otomatis dari API clan.</p>
        <label htmlFor="cwl-player-name">Nama pemain</label><input id="cwl-player-name" className="search-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama pemain" required />
        <label htmlFor="cwl-player-tag">Player tag</label><input id="cwl-player-tag" className="search-input" value={tag} onChange={(e) => setTag(e.target.value.toUpperCase())} placeholder="#2P0ABC123" required />
        <label htmlFor="cwl-player-th">Town Hall</label><select id="cwl-player-th" className="search-input" value={th} onChange={(e) => setTh(e.target.value)}>{Array.from({ length: 18 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>TH {n}</option>)}</select>
        {error && <div className="alert" role="alert">{error}</div>}
        <button type="submit" className="btn btn-primary" disabled={saving || !name.trim() || !tag.trim()}>{saving ? "Menyimpan..." : "Simpan pemain"}</button>
      </form>
    </div>
  </div>;
}
