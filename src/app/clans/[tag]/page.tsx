import Image from "next/image";
import Link from "next/link";
import RosterTable from "@/components/RosterTable";
import CwlRosterPanel from "@/containers/CwlRosterPanel";
import { isAdminSession } from "@/lib/adminAuth";
import { getConfiguredClans, getCwlTags } from "@/lib/clanData";
import { type APIClanMember, normalizeTag } from "@/lib/type";
import { officialClansApi } from "@/service/endpoints";

interface PageProps {
  params: Promise<{ tag: string }>;
}

export default async function ClanRosterPage({ params }: PageProps) {
  const { tag } = await params;
  const decoded = decodeURIComponent(tag);

  const [clans, clanResult, cwlTags] = await Promise.all([
    getConfiguredClans(),
    officialClansApi
      .getClan(decoded)
      .then((clan) => ({ clan, error: null as string | null }))
      .catch((e: Error) => ({ clan: null, error: e.message })),
    getCwlTags(decoded).catch(() => [] as string[]),
  ]);

  const clan = clanResult.clan;
  const isAdmin = await isAdminSession();

  // Admin memilih pemain dari semua clan yang terhubung untuk ditambahkan ke roster CWL.
  const candidates: APIClanMember[] = [];
  if (isAdmin) {
    const groups = await Promise.all(
      clans.map(async (c) => {
        try {
          const res = await officialClansApi.getClanMembers(c.tag);
          return (res?.items ?? []).map((m) => ({ ...m, clanName: c.name }));
        } catch {
          return [] as APIClanMember[];
        }
      }),
    );
    candidates.push(...groups.flat());
  }
  const badge = clan?.badgeUrls?.large || clan?.badgeUrls?.medium || clan?.badgeUrls?.small;

  return (
    <>
      <div className="page-header">
        <h1>Clan Roster</h1>
        <p>Lineup overview · Search by name or tag</p>
      </div>

      {clans.length > 1 && (
        <div className="round-tabs" style={{ marginBottom: 16 }}>
          {clans.map((c) => {
            const active = normalizeTag(c.tag) === normalizeTag(decoded);
            return (
              <Link
                key={c.id}
                href={`/clans/${normalizeTag(c.tag)}`}
                className={`round-tab${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                {c.name}
              </Link>
            );
          })}
        </div>
      )}

      {!clan ? (
        <div className="alert">
          Gagal memuat data clan #{normalizeTag(decoded)}
          {clanResult.error ? `: ${clanResult.error}` : "."}
        </div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="clan-head">
              {badge && (
                <Image src={badge} alt={`logo ${clan.name}`} width={64} height={64} />
              )}
              <div>
                <h1>{clan.name}</h1>
                <div className="meta mono">
                  #{normalizeTag(clan.tag)} · Level {clan.clanLevel}
                </div>
              </div>
              <span className="badge badge-red count">{clan.members}/50</span>
            </div>
            {clan.description && <p className="clan-desc">{clan.description}</p>}
          </div>

          <CwlRosterPanel
            key={normalizeTag(clan.tag)}
            clanTag={clan.tag}
            clanName={clan.name}
            isAdmin={isAdmin}
            candidates={candidates}
          />

          <div style={{ height: 16 }} />

          <RosterTable
            members={clan.memberList ?? []}
            cwlTags={cwlTags}
            clanName={clan.name}
          />
        </>
      )}
    </>
  );
}
