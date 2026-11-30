import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { supabase } from "@/lib/supabase";
import Navbar from "@/utility/navbar";
import QueryProvider from "@/utility/QueryProvider";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  themeColor: "#0a0a0f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  let logo: string | undefined;
  try {
    const { data } = await supabase
      .from("clans")
      .select("logo")
      .order("id", { ascending: true })
      .limit(1)
      .single();
    logo = data?.logo ?? undefined;
  } catch {
    logo = undefined;
  }

  return {
    title: "Clan Master — Command Center",
    description:
      "Command center for Clan Master family. Track wars, CWL, raids, and ranked performance.",
    icons: logo ? { icon: logo } : undefined,
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>
        <QueryProvider>
          <Navbar />
          <main className="app">{children}</main>
        </QueryProvider>
      </body>
    </html>
  );
}
