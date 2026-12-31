"use client";

import { useState } from "react";
import type { Piece } from "@/lib/store";
import PieceEditor from "../../piece-editor";
import PieceImage from "../../piece-image";
import { SizePicker, useTileSize } from "../../tile-size";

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
  const { size, choose, small } = useTileSize("closet-tile-size");

  return (
    <>
      <div className="h">
        <span>{title}</span>
        {pieces.length > 0 && (
          <SizePicker size={size} choose={choose} />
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
