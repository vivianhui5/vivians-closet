"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Nav({ toReview }: { toReview: number }) {
  const path = usePathname() ?? "/";
  if (path === "/login") return null;
  const links = [
    { href: "/", label: "Closet", on: path === "/" || path.startsWith("/closet") },
    { href: "/calendar", label: "Calendar", on: path.startsWith("/calendar") },
    { href: "/packing", label: "Packing", on: path.startsWith("/packing") },
    { href: "/outfits", label: "Outfit library", on: path.startsWith("/outfits") },
    { href: "/stats", label: "Stats", on: path.startsWith("/stats") },
  ];
  return (
    <nav className="nav">
      <Link href="/" className="logo" aria-label="Vivian's Closet, home">
        VIVIAN&apos;S CLOSET
      </Link>
      <div className="links">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={l.on ? "on" : ""}>
            {l.label}
          </Link>
        ))}
        {toReview > 0 && (
          <Link href="/review" className={`review${path.startsWith("/review") ? " on" : ""}`}>
            To review<span className="count">{toReview}</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
