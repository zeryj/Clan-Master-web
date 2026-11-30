import { redirect } from "next/navigation";

// Halaman admin lama dipindahkan ke tab Roster (kelola roster dilindungi password).
export default function LegacyAdminRedirect() {
  redirect("/clans");
}
