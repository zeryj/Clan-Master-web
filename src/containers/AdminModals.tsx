"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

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

export function LoginModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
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

export function AddClanModal({ onClose, onAdded }: { onClose: () => void; onAdded: (tag: string) => void }) {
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
