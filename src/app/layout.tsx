import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getCache, setCache } from "@/lib/cache";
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
  // Favicon jarang berubah: cache 10 menit supaya tidak ada query DB di tiap navigasi.
  let logo = getCache<string>("favicon-logo") ?? undefined;
  if (logo === undefined) {
    try {
      const { data } = await supabase
        .from("clans")
        .select("logo")
        .order("id", { ascending: true })
        .limit(1)
        .single();
      logo = data?.logo ?? undefined;
      if (logo) setCache("favicon-logo", logo, 600);
    } catch {
      logo = undefined;
    }
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  let metadataBase: URL | undefined;
  if (siteUrl) {
    try {
      metadataBase = new URL(siteUrl);
    } catch {
      console.warn("NEXT_PUBLIC_SITE_URL bukan URL yang valid.");
    }
  }

  return {
    metadataBase,
    title: {
      default: "Clan Master — Command Center",
      template: "%s | Clan Master",
    },
    description:
      "Command center for Clan Master family. Track wars, CWL, raids, and ranked performance.",
    applicationName: "Clan Master",
    icons: logo ? { icon: logo } : undefined,
    openGraph: {
      type: "website",
      siteName: "Clan Master",
      title: "Clan Master — Command Center",
      description: "Track wars, CWL, raids, and ranked performance.",
      ...(metadataBase ? { url: metadataBase } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: "Clan Master — Command Center",
      description: "Track wars, CWL, raids, and ranked performance.",
    },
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
