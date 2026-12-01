import type { Metadata } from "next";
import LegendLeaderboard from "@/containers/LegendLeaderboard";

export const metadata: Metadata = { title: "Legend II Leaderboard", description: "Lihat leaderboard dan statistik pemain Legend II." };

export default function LegendMembersPage() {
  return <LegendLeaderboard />;
}
