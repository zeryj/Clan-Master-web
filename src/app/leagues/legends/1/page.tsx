import type { Metadata } from "next";
import Legend1Leaderboard from "@/containers/Legend1Leaderboard";

export const metadata: Metadata = { title: "Legend I Leaderboard", description: "Lihat leaderboard dan statistik pemain Legend I." };

export default function LegendMembersPage() {
  return <Legend1Leaderboard />;
}
