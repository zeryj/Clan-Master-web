import type { Metadata } from "next";
import Link from "next/link";
import CwlGroupView from "@/containers/CwlGroupView";
import { getConfiguredClans } from "@/lib/clanData";
import { getCwlSummary } from "@/lib/cwl";
import type { CwlSummary } from "@/lib/cwlTypes";
import { normalizeTag } from "@/lib/type";

// Data CWL berubah selama war berlangsung, dan clan dipilih lewat ?clan=.
export const metadata: Metadata = { title: "Clan War League", description: "Pantau grup Clan War League, jadwal ronde, dan roster CWL Clan Master." };

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ clan?: string | string[] }>;
}

const GROUP_STATE: Record<string, { label: string; cls: string }> = {
  preparation: { label: "Persiapan", cls: "badge-blue" },
  inWar: { label: "Berlangsung", cls: "badge-gold" },
  ended: { label: "Selesai", cls: "badge-gray" },
};

/** "2026-11" → "November 2026" (atau bulan berjalan jika format tidak dikenali). */
function seasonLabel(season?: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(season ?? "");
  const date = m ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1)) : new Date();
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

export default async function CwlPage({ searchParams }: PageProps) {
  const { clan: clanParam } = await searchParams;
  const wanted = normalizeTag(Array.isArray(clanParam) ? (clanParam[0] ?? "") : (clanParam ?? ""));

  const clans = await getConfiguredClans();
  const selected = clans.find((c) => normalizeTag(c.tag) === wanted) ?? clans[0];

  let summary: CwlSummary | null = null;
  let error: string | null = null;
  if (selected) {
    try {
      summary = await getCwlSummary(selected.tag);
    } catch (e) {
      error = e instanceof Error ? e.message : "Terjadi kesalahan.";
    }
  }

  const groupState = summary ? GROUP_STATE[summary.state] : undefined;

  return (
    <>
      <div className="page-header">
        <h1>CWL Tracker</h1>
        <p>
          {summary ? `${seasonLabel(summary.season)} · Group CWL` : "Informasi group Clan War League"}
          {groupState && (
            <>
              {" "}
              <span className={`badge ${groupState.cls}`}>{groupState.label}</span>
            </>
          )}
        </p>
      </div>

      {clans.length > 1 && (
        <div className="round-tabs" style={{ marginBottom: 16 }}>
          {clans.map((c) => {
            const active = selected && normalizeTag(c.tag) === normalizeTag(selected.tag);
            return (
              <Link
                key={c.id}
                href={`/cwl?clan=${normalizeTag(c.tag)}`}
                className={`round-tab${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {c.name}
              </Link>
            );
          })}
        </div>
      )}

      {!selected ? (
        <div className="card">
          <p className="empty-state">
            Belum ada clan. Admin dapat menambahkan clan lewat tab <Link href="/clans">Roster</Link>.
          </p>
        </div>
      ) : error ? (
        <div className="alert">Gagal memuat data CWL: {error}</div>
      ) : !summary ? (
        <div className="card">
          <p className="empty-state">Clan ini belum atau tidak sedang berada di group CWL musim ini.</p>
        </div>
      ) : (
        <CwlGroupView key={summary.clanTag} summary={summary} />
      )}
    </>
  );
}
