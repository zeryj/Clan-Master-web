import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card" style={{ padding: 24, textAlign: "center" }}>
      <h2 style={{ marginBottom: 8 }}>Halaman tidak ditemukan</h2>
      <Link href="/" className="btn btn-primary">
        Kembali ke Dashboard
      </Link>
    </div>
  );
}
