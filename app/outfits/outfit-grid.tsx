"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { fmt } from "@/lib/dates";
import type { Outfit } from "@/lib/plans";
import type { Piece } from "@/lib/store";
import Cover from "../cover";
import PieceImage from "../piece-image";
import OutfitModal from "../outfit-modal";
import Sheet from "../sheet";
import { iso, weekStart } from "@/lib/dates";

type Look = Outfit & { pieces: Piece[]; days: { date: string; label: string }[] };

const when = (d: { date: string; label: string }) =>
  `${fmt(d.date, { month: "short", day: "numeric" })}${d.label ? ` · ${d.label}` : ""}`;

// "Worn 3 times · 1 planned", counting today as worn.
const wornTitle = (days: { date: string }[]) => {
  const today = iso(new Date());
  const worn = days.filter((d) => d.date <= today).length;
  const planned = days.length - worn;
  const w = worn === 0 ? "Not worn yet" : `Worn ${worn === 1 ? "once" : `${worn} times`}`;
  return planned ? `${w} · ${planned} planned` : w;
};

const words = (s: string) => s.toLowerCase().split(/\s+/).filter(Boolean);
const matches = (p: Piece, q: string[]) =>
  q.every((w) => `${p.name} ${p.color} ${p.category}`.toLowerCase().includes(w));

export default function OutfitGrid({
  looks,
  pieces,
  closet,
  categories,
  initialPiece,
}: {
  looks: Look[];
  pieces: Piece[]; // pieces used in some outfit, for search suggestions
  closet: Piece[];
  categories: string[];
  initialPiece?: string;
}) {
  const [text, setText] = useState("");
  const [piece, setPiece] = useState<Piece | undefined>(pieces.find((p) => p.id === initialPiece));
  const [open, setOpen] = useState(false);
  const [viewing, setViewing] = useState<Look | null>(null);
  const [making, setMaking] = useState(false);

  const q = words(text);
  const suggestions = q.length ? pieces.filter((p) => matches(p, q)).slice(0, 6) : [];

  const shown = useMemo(() => {
    if (piece) return looks.filter((o) => o.pieces.some((p) => p.id === piece.id));
    if (!q.length) return looks;
    // Outfits that use a piece matching every word.
    return looks.filter(
      (o) => o.pieces.some((p) => matches(p, q)),
    );
  }, [looks, piece, q]);

  const choose = (p: Piece) => {
    setPiece(p);
    setText("");
    setOpen(false);
  };

  return (
    <main>
      <div className="h">
        <span className="title">
          Library <span className="g">{shown.length === looks.length ? looks.length : `${shown.length} of ${looks.length}`}</span>
        </span>
      </div>

      <div className="search">
        {piece ? (
          <div className="chip">
            <PieceImage piece={piece} />
            <span>Outfits with {piece.name}</span>
            <button className="g" onClick={() => setPiece(undefined)} aria-label="Clear">
              ×
            </button>
          </div>
        ) : (
          <label className="field">
            <input
              value={text}
              placeholder="Search outfits by piece, e.g. bomber, black skirt"
              onChange={(e) => (setText(e.target.value), setOpen(true))}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && suggestions[0]) choose(suggestions[0]);
                if (e.key === "Escape") setText("");
              }}
            />
          </label>
        )}
        {open && suggestions.length > 0 && (
          <ul className="csel-list">
            {suggestions.map((p) => (
              <li key={p.id} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(p)}>
                <PieceImage piece={p} />
                <span>{p.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {shown.length === 0 && (q.length > 0 || piece) ? (
        <p className="g">No outfits use that yet.</p>
      ) : (
        <div className="tiles">
          {shown.map((o) => (
            <button key={o.id} className="tile" onClick={() => setViewing(o)}>
              <Cover all pieces={o.pieces} empty="No pieces" />
              {o.days.length > 0 && (
                <div className="days g">
                  {o.days.slice(0, 3).map(when).join(", ")}
                  {o.days.length > 3 && ` +${o.days.length - 3}`}
                </div>
              )}
            </button>
          ))}
          {!piece && !q.length && (
            <button className="tile" onClick={() => setMaking(true)}>
              <Cover pieces={[]} empty="+ New outfit" />
            </button>
          )}
        </div>
      )}

      {making && (
        <OutfitModal title="New outfit" onClose={() => setMaking(false)} pieces={closet} categories={categories} />
      )}

      {viewing && (
        <Sheet
          title={wornTitle(viewing.days)}
          onClose={() => setViewing(null)}
        >
          <div className="look-view">
            <Cover all pieces={viewing.pieces} empty="No pieces" />
            <div>
              {viewing.days.length > 0 && (
                <ul className="worn">
                  {viewing.days.map((d, i) => (
                    <li key={i}>
                      <Link href={`/calendar?week=${weekStart(d.date)}`}>
                        {fmt(d.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                      </Link>
                      <span className="g">{d.label}</span>
                    </li>
                  ))}
                </ul>
              )}
              <ul className="plist">
                {viewing.pieces.map((p) => (
                  <li key={p.id}>
                    <PieceImage piece={p} />
                    <span>{p.name}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Sheet>
      )}
    </main>
  );
}
