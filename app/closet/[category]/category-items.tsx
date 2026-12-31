"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { slug } from "@/lib/categories";
import type { Piece } from "@/lib/store";
import PieceEditor from "../../piece-editor";
import PieceImage from "../../piece-image";
import { SizePicker, useTileSize } from "../../tile-size";

export default function CategoryItems({
  category,
  pieces,
  categories,
}: {
  category: string;
  pieces: Piece[];
  categories: string[];
}) {
  const [editing, setEditing] = useState<Piece | null>(null);
  const { size, choose, small } = useTileSize("closet-tile-size");
  const router = useRouter();
  const [renaming, setRenaming] = useState(false);
  const [error, setError] = useState("");

  const rename = async (raw: string) => {
    const to = raw.trim();
    if (!to || to === category) return setRenaming(false);
    const res = await fetch("/api/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from: category, to }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setError(json.error || `Couldn't rename it (error ${res.status}).`);
    setError("");
    setRenaming(false);
    const name = (json as string[]).find((c) => slug(c) === slug(to)) ?? to;
    router.replace(`/closet/${slug(name)}`);
    router.refresh();
  };

  return (
    <>
      <div className="h">
        {renaming ? (
          <span className="rename">
            <label className="field">
              <input
                autoFocus
                defaultValue={category}
                aria-label="Category name"
                maxLength={30}
                onFocus={(e) => e.currentTarget.select()}
                onBlur={(e) => rename(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                  if (e.key === "Escape") {
                    e.currentTarget.value = category;
                    setError("");
                    e.currentTarget.blur();
                  }
                }}
              />
            </label>
            {error && <span className="err">{error}</span>}
          </span>
        ) : (
          <span className="tools">
            <span className="title">
              {category} <span className="g">{pieces.length}</span>
            </span>
            <button className="g link" onClick={() => setRenaming(true)}>
              Rename
            </button>
          </span>
        )}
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
