"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="card" style={{ padding: 24, textAlign: "center" }}>
      <h2 style={{ marginBottom: 8 }}>Terjadi kesalahan</h2>
      <p className="empty-state" style={{ marginBottom: 16 }}>
        Data tidak bisa dimuat (API Clash of Clans atau database sedang sibuk).
        {error.digest ? ` Kode: ${error.digest}` : ""}
      </p>
      <button type="button" className="btn btn-primary" onClick={() => reset()}>
        Coba lagi
      </button>
    </div>
  );
}
