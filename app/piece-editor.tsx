"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cleanName, slug } from "@/lib/categories";
import type { Piece } from "@/lib/store";
import CategorySelect from "./category-select";
import PieceImage from "./piece-image";
import Sheet from "./sheet";

async function send(url: string, method: string, body?: object) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Something went wrong (error ${res.status}).`);
  return json;
}

// Rename a piece, move it to another category, or delete it.
export default function PieceEditor({
  piece,
  categories,
  onClose,
}: {
  piece: Piece;
  categories: string[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [p, setP] = useState(piece);
  const [naming, setNaming] = useState(false);
  const [error, setError] = useState("");

  const save = async (change: Partial<Piece>) => {
    const before = p;
    setP({ ...p, ...change });
    setError("");
    try {
      await send(`/api/pieces/${p.id}`, "PATCH", change);
      router.refresh();
    } catch (e) {
      setP(before);
      setError((e as Error).message);
    }
  };

  const newCategory = async (raw: string) => {
    setNaming(false);
    const name = cleanName(raw);
    if (!name) return;
    const existing = categories.find((c) => slug(c) === slug(name));
    try {
      if (!existing) await send("/api/categories", "POST", { name });
      await save({ category: existing ?? name });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete "${p.name}"? It also comes out of any outfits. This can't be undone.`)) return;
    try {
      await send(`/api/pieces/${p.id}`, "DELETE");
      onClose();
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Sheet narrow title="Edit piece" onClose={onClose}>
      <div className="editor">
        <PieceImage piece={p} />
        <div className="fields">
          <label className="field big">
            <input
              defaultValue={p.name}
              aria-label="Name"
              placeholder="Name"
              maxLength={60}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v && v !== p.name) save({ name: v });
                else e.target.value = p.name;
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
          </label>
          {naming ? (
            <label className="field">
              <input
                autoFocus
                placeholder="New category name"
                maxLength={30}
                onKeyDown={(e) => {
                  if (e.key === "Escape") e.currentTarget.value = "";
                  if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
                }}
                onBlur={(e) => newCategory(e.currentTarget.value)}
              />
            </label>
          ) : (
            <CategorySelect
              value={p.category}
              categories={categories}
              onPick={(category) => save({ category })}
              onNew={() => setNaming(true)}
            />
          )}
          <label className="field color">
            <span className="g">Colour</span>
            <input
              defaultValue={p.color}
              aria-label="Colour"
              placeholder="Colour"
              maxLength={30}
              onBlur={(e) => {
                const v = e.target.value.trim();
                if (v !== p.color) save({ color: v });
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
          </label>
          {error && <span className="err">{error}</span>}
          <div className="links">
            <Link href={`/outfits?piece=${p.id}`} className="g link">
              See outfits with it
            </Link>
            <button className="g link del" onClick={remove}>
              Delete piece
            </button>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
