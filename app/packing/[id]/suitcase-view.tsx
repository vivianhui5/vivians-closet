"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Outfit, Suitcase } from "@/lib/plans";
import type { Piece } from "@/lib/store";
import Cover from "../../cover";
import PieceImage from "../../piece-image";
import Sheet from "../../sheet";

type Look = Outfit & { pieces: Piece[] };

export default function SuitcaseView({
  suitcase,
  outfits,
  closet,
  categories,
}: {
  suitcase: Suitcase;
  outfits: Look[];
  closet: Piece[];
  categories: string[];
}) {
  const router = useRouter();
  const [s, setS] = useState(suitcase);
  const [picking, setPicking] = useState<"outfits" | "pieces" | null>(null);
  const [error, setError] = useState("");

  const save = async (patch: Partial<Suitcase>) => {
    const before = s;
    setS({ ...s, ...patch });
    const res = await fetch(`/api/suitcases/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      setS(before);
      setError((await res.json()).error || "Couldn't save.");
    }
  };

  const toggle = (key: "outfitIds" | "pieceIds" | "packedIds", id: string) =>
    save({ [key]: s[key].includes(id) ? s[key].filter((x) => x !== id) : [...s[key], id] });

  const remove = async () => {
    if (!confirm(`Delete the suitcase "${s.name}"? Its outfits stay in Outfits.`)) return;
    await fetch(`/api/suitcases/${s.id}`, { method: "DELETE" });
    router.push("/packing");
    router.refresh();
  };

  const looks = outfits.filter((o) => s.outfitIds.includes(o.id));
  const byPiece = useMemo(() => new Map(closet.map((p) => [p.id, p])), [closet]);

  // Packing list: every piece, with the outfits it's for.
  const list = useMemo(() => {
    const rows = new Map<string, { piece: Piece; outfits: string[]; extra: boolean }>();
    for (const o of looks)
      for (const p of o.pieces) {
        const r = rows.get(p.id) ?? { piece: p, outfits: [], extra: false };
        r.outfits.push(o.name);
        rows.set(p.id, r);
      }
    for (const id of s.pieceIds) {
      const p = byPiece.get(id);
      if (!p) continue;
      const r = rows.get(id) ?? { piece: p, outfits: [], extra: false };
      r.extra = true;
      rows.set(id, r);
    }
    const order = (c: string) => (categories.indexOf(c) + 1 || 99);
    return [...rows.values()].sort((a, b) => order(a.piece.category) - order(b.piece.category));
  }, [looks, s.pieceIds, byPiece, categories]);

  const packed = list.filter((r) => s.packedIds.includes(r.piece.id)).length;
  const inOutfits = new Set(looks.flatMap((o) => o.pieces.map((p) => p.id)));

  return (
    <main>
      <div className="h">
        <Link href="/packing" className="g">
          ← Packing
        </Link>
        <button className="g link" onClick={remove}>
          Delete suitcase
        </button>
      </div>

      <div className="trip-head">
        <label className="field big">
          <input
            defaultValue={s.name}
            aria-label="Suitcase name"
            onBlur={(e) => e.target.value.trim() && e.target.value !== s.name && save({ name: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          />
        </label>
        <label className="field">
          <span className="g">Leave</span>
          <input type="date" value={s.startDate} onChange={(e) => save({ startDate: e.target.value })} />
        </label>
        <label className="field">
          <span className="g">Return</span>
          <input type="date" value={s.endDate} onChange={(e) => save({ endDate: e.target.value })} />
        </label>
      </div>
      {error && <p className="notice">{error}</p>}

      <div className="sec-h">
        <span>
          Outfits <span className="g">{looks.length}</span>
        </span>
        <span className="tools">
          <button className="g link" onClick={() => setPicking("outfits")}>
            Add outfits
          </button>
          <Link href={`/outfits/new?suitcase=${s.id}`}>Create outfit</Link>
        </span>
      </div>
      {looks.length === 0 ? (
        <p className="g">
          Add outfits you already have, or create new ones from what&apos;s in this suitcase or your closet.
        </p>
      ) : (
        <div className="tiles small">
          {looks.map((o) => (
            <div key={o.id}>
              <Link href={`/outfits/${o.id}?suitcase=${s.id}`}>
                <Cover all pieces={o.pieces} empty="No pieces" />
              </Link>
              <div className="row">
                <span>{o.name}</span>
                <button className="g link" onClick={() => toggle("outfitIds", o.id)}>
                  Take out
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="sec-h">
        <span>
          Packing list <span className="g">{list.length ? `${packed} of ${list.length} packed` : ""}</span>
        </span>
        <span className="tools">
          {packed > 0 && (
            <button className="g link" onClick={() => save({ packedIds: [] })}>
              Unpack all
            </button>
          )}
          <button className="g link" onClick={() => setPicking("pieces")}>
            Add pieces
          </button>
        </span>
      </div>
      {list.length === 0 ? (
        <p className="g">Pieces from the outfits show up here, plus anything extra you add.</p>
      ) : (
        <ul className="pack">
          {list.map(({ piece, outfits: names, extra }) => {
            const done = s.packedIds.includes(piece.id);
            return (
              <li key={piece.id} className={done ? "done" : ""}>
                <button className="check" onClick={() => toggle("packedIds", piece.id)} aria-pressed={done}>
                  <span className="box" />
                  <PieceImage piece={piece} />
                  <span className="nm">{piece.name}</span>
                  <span className="g for">{names.length ? names.join(", ") : "Extra"}</span>
                  <span className="g cat">{piece.category}</span>
                </button>
                {extra && !names.length ? (
                  <button className="g x" onClick={() => toggle("pieceIds", piece.id)} aria-label={`Take out ${piece.name}`}>
                    ×
                  </button>
                ) : (
                  <span className="x" />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {picking === "outfits" && (
        <Sheet title="Add outfits" onClose={() => setPicking(null)}>
          {outfits.length === 0 ? (
            <p className="g">
              No outfits yet. <Link href={`/outfits/new?suitcase=${s.id}`} className="u">Create one</Link>
            </p>
          ) : (
            <div className="tiles small">
              {outfits.map((o) => {
                const on = s.outfitIds.includes(o.id);
                return (
                  <button key={o.id} className={`tile${on ? " cur" : ""}`} onClick={() => toggle("outfitIds", o.id)}>
                    <Cover all pieces={o.pieces} empty="No pieces" />
                    <div className="row">
                      <span>{o.name}</span>
                      {on && <span className="g">Packed</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Sheet>
      )}

      {picking === "pieces" && (
        <Sheet title="Add pieces" onClose={() => setPicking(null)}>
          <div className="picker">
            {closet.map((p) => {
              const fromOutfit = inOutfits.has(p.id);
              const on = fromOutfit || s.pieceIds.includes(p.id);
              return (
                <button
                  key={p.id}
                  className={on ? "sel" : ""}
                  disabled={fromOutfit}
                  onClick={() => toggle("pieceIds", p.id)}
                  aria-pressed={on}
                >
                  <PieceImage piece={p} />
                  <span className="nm">{p.name}</span>
                  {fromOutfit && <span className="g nm">In an outfit</span>}
                </button>
              );
            })}
          </div>
        </Sheet>
      )}
    </main>
  );
}
