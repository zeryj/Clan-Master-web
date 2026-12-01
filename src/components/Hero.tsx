import Image from "next/image";
import Link from "next/link";

export default function Hero() {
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
      <div className="hero-mascot-wrap">
        <Image
          src="/maskot.webp"
          alt="Clan Master Mascot"
          className="hero-mascot"
          width={680}
          height={680}
          sizes="(max-width: 768px) 210px, 340px"
          priority
        />
      </div>
    </div>
  );
}
