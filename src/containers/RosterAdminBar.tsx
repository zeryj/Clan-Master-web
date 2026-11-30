"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AddClanModal, LoginModal } from "@/containers/AdminModals";
import { normalizeTag } from "@/lib/type";

interface Props {
  isAdmin: boolean;
}

/** Bar kontrol admin di halaman roster (login / tambah clan / logout). */
export default function RosterAdminBar({ isAdmin }: Props) {
  const router = useRouter();
  const [loginOpen, setLoginOpen] = useState(false);
  const [addClanOpen, setAddClanOpen] = useState(false);

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.refresh();
  }

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h2>Kelola Roster</h2>
          {isAdmin ? (
            <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <span className="badge badge-green">Mode admin</span>
              <button type="button" className="btn btn-ghost" onClick={logout}>
                Keluar
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => setLoginOpen(true)}>
              🔒 Login admin
            </button>
          )}
        </div>
        {isAdmin && (
          <div
            style={{
              padding: "14px 18px",
              display: "flex",
              gap: 8,
              alignItems: "center",
              flexWrap: "wrap",
            }}
          >
            <button type="button" className="btn btn-primary" onClick={() => setAddClanOpen(true)}>
              + Tambah clan
            </button>
            <span className="muted" style={{ fontSize: "0.8rem" }}>
              Data clan dan pemain sepenuhnya dari database, tanpa API CoC.
            </span>
          </div>
        )}
      </div>

      {loginOpen && !isAdmin && (
        <LoginModal
          onClose={() => setLoginOpen(false)}
          onSuccess={() => {
            setLoginOpen(false);
            router.refresh();
          }}
        />
      )}

      {addClanOpen && isAdmin && (
        <AddClanModal
          onClose={() => setAddClanOpen(false)}
          onAdded={(tag) => {
            setAddClanOpen(false);
            router.push(`/clans/${normalizeTag(tag)}`);
            router.refresh();
          }}
        />
      )}
    </>
  );
}
