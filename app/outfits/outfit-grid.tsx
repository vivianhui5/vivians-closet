"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Outfit } from "@/lib/plans";
import type { Piece } from "@/lib/store";
import Cover from "../cover";
import PieceImage from "../piece-image";

type Look = Outfit & { pieces: Piece[] };

const words = (s: string) => s.toLowerCase().split(/\s+/).filter(Boolean);
const matches = (p: Piece, q: string[]) =>
  q.every((w) => `${p.name} ${p.color} ${p.category}`.toLowerCase().includes(w));

export default function OutfitGrid({ looks, pieces, initialPiece }: { looks: Look[]; pieces: Piece[]; initialPiece?: string }) {
  const [text, setText] = useState("");
  const [piece, setPiece] = useState<Piece | undefined>(pieces.find((p) => p.id === initialPiece));
  const [open, setOpen] = useState(false);

  const q = words(text);
  const suggestions = q.length ? pieces.filter((p) => matches(p, q)).slice(0, 6) : [];

  const shown = useMemo(() => {
    if (piece) return looks.filter((o) => o.pieces.some((p) => p.id === piece.id));
    if (!q.length) return looks;
    // Outfits whose name matches, or that use a piece matching every word.
    return looks.filter(
      (o) => q.every((w) => o.name.toLowerCase().includes(w)) || o.pieces.some((p) => matches(p, q)),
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
        <span>
          Outfits <span className="g">{shown.length === looks.length ? looks.length : `${shown.length} of ${looks.length}`}</span>
        </span>
        <Link href="/outfits/new">New outfit</Link>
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
            <Link key={o.id} href={`/outfits/${o.id}`}>
              <Cover all pieces={o.pieces} empty="No pieces" />
              <div className="row">
                <span>{o.name}</span>
                <span className="g">{o.pieces.length}</span>
              </div>
            </Link>
          ))}
          {!piece && !q.length && (
            <Link href="/outfits/new">
              <Cover pieces={[]} empty="+ New outfit" />
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
