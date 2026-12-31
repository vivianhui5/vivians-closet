"use client";

import { useState } from "react";
import type { Piece } from "@/lib/store";
import PieceEditor from "../../piece-editor";
import PieceImage from "../../piece-image";

export default function CategoryItems({ pieces, categories }: { pieces: Piece[]; categories: string[] }) {
  const [editing, setEditing] = useState<Piece | null>(null);
  return (
    <>
      <div className="items">
        {pieces.map((p) => (
          <button key={p.id} className="item" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
            <PieceImage piece={p} />
            <span className="nm row">
              <span>{p.name}</span>
              <span className="g edit">Edit</span>
            </span>
          </button>
        ))}
      </div>
      {editing && <PieceEditor piece={editing} categories={categories} onClose={() => setEditing(null)} />}
    </>
  );
}
