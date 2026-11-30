"use client";

import Link from "next/link";
import { useState } from "react";

export default function Hero() {
  const [mascotOk, setMascotOk] = useState(true);

  return (
    <div className="hero">
      <div className="hero-content">
        <h1>
          War Is Life.
          <br />
          <span>No Mercy!</span>
        </h1>
        <p>
          Command center for Clan Master family. Track wars, CWL, raids, and
          ranked performance.
        </p>
        <div className="hero-actions">
          <Link href="/clans" className="btn btn-primary">
            View Rosters
          </Link>
          <Link href="/war" className="btn btn-ghost">
            Current War
          </Link>
        </div>
      </div>
      {mascotOk && (
        <div className="hero-mascot-wrap">
          {/* biome-ignore lint/performance/noImgElement: maskot opsional di /public, disembunyikan bila tidak ada */}
          <img
            src="/maskot.png"
            alt="Clan Master Mascot"
            className="hero-mascot"
            onError={() => setMascotOk(false)}
          />
        </div>
      )}
    </div>
  );
}
