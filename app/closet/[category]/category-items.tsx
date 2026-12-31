"use client";

import { useEffect, useState } from "react";
import type { Piece } from "@/lib/store";
import PieceEditor from "../../piece-editor";
import PieceImage from "../../piece-image";

// How many pieces fit on screen: large tiles, then about 20, 50 or 100 at a time.
const SIZES = [
  { key: "l", label: "Large" },
  { key: "20", label: "20" },
  { key: "50", label: "50" },
  { key: "100", label: "100" },
] as const;
type Size = (typeof SIZES)[number]["key"];
const KEY = "closet-tile-size";

export default function CategoryItems({
  title,
  pieces,
  categories,
}: {
  title: React.ReactNode;
  pieces: Piece[];
  categories: string[];
}) {
  const [editing, setEditing] = useState<Piece | null>(null);
  const [size, setSize] = useState<Size>("l");
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (SIZES.some((s) => s.key === saved)) setSize(saved as Size);
  }, []);
  const choose = (s: Size) => {
    setSize(s);
    localStorage.setItem(KEY, s);
  };
  const small = size === "50" || size === "100"; // names hide; hover shows them

  return (
    <>
      <div className="h">
        <span>{title}</span>
        {pieces.length > 0 && (
          <span className="sizes" role="group" aria-label="Tile size">
            {SIZES.map((s) => (
              <button
                key={s.key}
                className={size === s.key ? "on" : ""}
                aria-pressed={size === s.key}
                title={s.key === "l" ? "Large tiles" : `About ${s.label} on screen`}
                onClick={() => choose(s.key)}
              >
                {s.label}
              </button>
            ))}
          </span>
        )}
      </div>
      {pieces.length > 0 && (
        <div className={`items size-${size}`}>
          {pieces.map((p) => (
            <button
              key={p.id}
              className="item"
              onClick={() => setEditing(p)}
              aria-label={`Edit ${p.name}`}
              title={small ? p.name : undefined}
            >
              <PieceImage piece={p} />
              {!small && (
                <span className="nm row">
                  <span>{p.name}</span>
                  <span className="g edit">Edit</span>
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      {editing && <PieceEditor piece={editing} categories={categories} onClose={() => setEditing(null)} />}
    </>
  );
}
