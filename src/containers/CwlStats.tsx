import type { APIClanMember } from "@/lib/type";

interface Props {
  members: APIClanMember[];
}

/** Ringkasan 4 kartu di atas daftar peserta CWL (gaya CWL Tracker). */
export default function CwlStats({ members }: Props) {
  const levels = members
    .map((m) => m.townHallLevel)
    .filter((t): t is number => typeof t === "number" && t > 0);

  const total = members.length;
  const avg = levels.length ? levels.reduce((a, b) => a + b, 0) / levels.length : 0;
  const max = levels.length ? Math.max(...levels) : 0;
  const min = levels.length ? Math.min(...levels) : 0;
  const countAt = (lvl: number) => levels.filter((t) => t === lvl).length;

  return (
    <div className="grid-4">
      <div className="stat-card">
        <div className="label">Total Peserta</div>
        <div className="value">{total}</div>
        <div className="sub">Pemain terdaftar</div>
      </div>
      <div className="stat-card">
        <div className="label">Rata-rata TH</div>
        <div className="value">{levels.length ? avg.toFixed(1) : "—"}</div>
        <div className="sub">Semua peserta</div>
      </div>
      <div className="stat-card">
        <div className="label">TH Tertinggi</div>
        <div className="value" style={{ color: "var(--gold)" }}>
          {max ? `TH${max}` : "—"}
        </div>
        <div className="sub">{max ? `${countAt(max)} pemain` : "Belum ada data"}</div>
      </div>
      <div className="stat-card">
        <div className="label">TH Terendah</div>
        <div className="value">{min ? `TH${min}` : "—"}</div>
        <div className="sub">{min ? `${countAt(min)} pemain` : "Belum ada data"}</div>
      </div>
    </div>
  );
}
