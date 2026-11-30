/** Tampil instan saat berpindah halaman yang menunggu data CoC API / Supabase. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-line" style={{ width: "60%" }} />
      <div className="grid-4" style={{ marginTop: 16 }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton skeleton-block" />
        ))}
      </div>
      <div className="skeleton skeleton-block" style={{ marginTop: 16, height: 260 }} />
      <span className="sr-only" style={{ position: "absolute", left: -9999 }}>
        Memuat…
      </span>
    </div>
  );
}
