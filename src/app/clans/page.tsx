import ClansRoster from "@/containers/ClansRoster";
import { isAdminSession } from "@/lib/adminAuth";
import { getConfiguredClans } from "@/lib/clanData";

export const dynamic = "force-dynamic";

export default async function ClansIndex() {
  const [clans, isAdmin] = await Promise.all([getConfiguredClans(), isAdminSession()]);
  return <ClansRoster clans={clans} isAdmin={isAdmin} />;
}
