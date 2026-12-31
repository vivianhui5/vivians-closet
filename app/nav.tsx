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
    { href: "/outfits", label: "Library", on: path.startsWith("/outfits") },
    { href: "/stats", label: "Stats", on: path.startsWith("/stats") },
  ];
  return (
    <nav className="nav">
      <Link href="/" className="logo" aria-label="Vivian's Closet, home">
        VIVIAN&apos;S CLOSET
        <svg className="heart" width="13" height="12" viewBox="0 0 24 22" aria-hidden="true">
          <path
            d="M12 20.5s-8.5-5.2-10.2-10.6C.6 6 3 2 6.9 2 9.3 2 11 3.4 12 5.2 13 3.4 14.7 2 17.1 2 21 2 23.4 6 22.2 9.9 20.5 15.3 12 20.5 12 20.5z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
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
