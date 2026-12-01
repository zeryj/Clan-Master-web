import type { Metadata } from "next";
import ClansRoster from "@/containers/ClansRoster";
import { isAdminSession } from "@/lib/adminAuth";
import { getConfiguredClans } from "@/lib/clanData";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Clan Roster",
  description: "Lihat daftar clan dan pemain yang terdaftar dalam CWL roster Clan Master.",
};

export default async function ClansIndex() {
  const [clans, isAdmin] = await Promise.all([getConfiguredClans(), isAdminSession()]);
  return <ClansRoster clans={clans} isAdmin={isAdmin} />;
}
