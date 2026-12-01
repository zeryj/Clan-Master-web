import type { Metadata } from "next";
import LegendLeaderboard from "@/containers/LegendLeaderboard";

export const metadata: Metadata = { title: "Legend III Leaderboard", description: "Lihat leaderboard dan statistik pemain Legend III." };

export default function LegendMembersPage() {
  return <LegendLeaderboard />;
}
