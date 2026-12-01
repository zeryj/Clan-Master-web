"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

interface NavItem {
  href: string;
  label: string;
  icon: string;
  match: (path: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: "⌂", match: (p) => p === "/" },
  { href: "/clans", label: "Roster", icon: "☰", match: (p) => p.startsWith("/clans") },
  { href: "/war", label: "War", icon: "⚔", match: (p) => p.startsWith("/war") },
  { href: "/cwl", label: "CWL", icon: "🏆", match: (p) => p.startsWith("/cwl") },
  { href: "/raid", label: "Raid", icon: "🏛", match: (p) => p.startsWith("/raid") },
  { href: "/leagues/legends/2", label: "Ranked", icon: "📊", match: (p) => p.startsWith("/leagues") },
];

const BOTTOM_LABEL: Record<string, string> = { Dashboard: "Home" };

export default function Navbar() {
  const pathname = usePathname() ?? "/";
  const season = new Date().toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  return (
    <>
      <nav className="nav">
        <div className="nav-inner">
          <Link href="/" className="nav-brand">
            <div className="logo">⚔</div>
            <span>Clan Master</span>
          </Link>
          <div className="nav-links">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link${item.match(pathname) ? " active" : ""}`}
                aria-current={item.match(pathname) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="nav-season" suppressHydrationWarning>
            {season}
          </div>
        </div>
      </nav>

      <nav className="bottom-nav" aria-label="Navigasi utama">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`bottom-nav-btn${item.match(pathname) ? " active" : ""}`}
            aria-current={item.match(pathname) ? "page" : undefined}
          >
            <span className="ico">{item.icon}</span>
            {BOTTOM_LABEL[item.label] ?? item.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
