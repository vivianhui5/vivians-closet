"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Outfit, Suitcase } from "@/lib/plans";
import type { Piece } from "@/lib/store";
import Cover from "../../cover";
import PieceImage from "../../piece-image";
import OutfitModal from "../../outfit-modal";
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
  useEffect(() => setS(suitcase), [suitcase]); // pick up outfits made in the modal
  const [picking, setPicking] = useState<"outfits" | "pieces" | null>(null);
  const [error, setError] = useState("");
  const [building, setBuilding] = useState<{ outfit?: Outfit } | null>(null);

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
      setError((await res.json().catch(() => ({}))).error || `Couldn't save (error ${res.status}).`);
    }
  };

  const toggle = (key: "outfitIds" | "pieceIds", id: string) =>
    save({ [key]: s[key].includes(id) ? s[key].filter((x) => x !== id) : [...s[key], id] });

  const remove = async () => {
    if (!confirm(`Delete the suitcase "${s.name}"? Its outfits stay in your library.`)) return;
    await fetch(`/api/suitcases/${s.id}`, { method: "DELETE" });
    router.push("/packing");
    router.refresh();
  };

  const looks = outfits.filter((o) => s.outfitIds.includes(o.id));
  const byPiece = useMemo(() => new Map(closet.map((p) => [p.id, p])), [closet]);

  // Everything going in the suitcase, with the outfits each piece is for.
  const list = useMemo(() => {
    const rows = new Map<string, { piece: Piece; outfits: string[]; extra: boolean }>();
    for (const o of looks)
      for (const p of o.pieces) {
        const r = rows.get(p.id) ?? { piece: p, outfits: [], extra: false };
        r.outfits.push(s.labels?.[o.id] || "Outfit");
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
  }, [looks, s.pieceIds, s.labels, byPiece, categories]);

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
          <button onClick={() => setBuilding({})}>Create outfit</button>
        </span>
      </div>
      {looks.length === 0 ? (
        <div className="tiles small">
          <button className="tile" onClick={() => setPicking("outfits")}>
            <div className="cover one">
              <div className="empty">+ Add outfit</div>
            </div>
          </button>
        </div>
      ) : (
        <div className="tiles small">
          {looks.map((o) => (
            <div key={o.id}>
              <button className="tile" onClick={() => setBuilding({ outfit: o })} aria-label="Edit outfit">
                <Cover all pieces={o.pieces} empty="No pieces" />
              </button>
              <div className="row">
                <label className="field label">
                  <input
                    defaultValue={s.labels?.[o.id] ?? ""}
                    placeholder="Label"
                    aria-label="Label"
                    maxLength={60}
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      if (v !== (s.labels?.[o.id] ?? "")) save({ labels: { ...s.labels, [o.id]: v } });
                    }}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  />
                </label>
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
          Bringing <span className="g">{list.length ? `${list.length} ${list.length === 1 ? "piece" : "pieces"}` : ""}</span>
        </span>
        <button className="g link" onClick={() => setPicking("pieces")}>
          Add pieces
        </button>
      </div>
      {list.length === 0 ? (
        <div className="items">
          <button className="tile" onClick={() => setPicking("pieces")}>
            <div className="cover one">
              <div className="empty">+ Add pieces</div>
            </div>
          </button>
        </div>
      ) : (
        <div className="items">
          {list.map(({ piece, outfits: names, extra }) => (
            <div key={piece.id}>
              <PieceImage piece={piece} />
              <div className="nm row">
                <span>{piece.name}</span>
                {extra && !names.length && (
                  <button className="g link" onClick={() => toggle("pieceIds", piece.id)}>
                    Take out
                  </button>
                )}
              </div>
              <div className="g">
                {names.length
                  ? names.every((n) => n === "Outfit")
                    ? names.length === 1 ? "In an outfit" : `In ${names.length} outfits`
                    : [...new Set(names.filter((n) => n !== "Outfit"))].join(", ")
                  : "Extra"}
              </div>
            </div>
          ))}
        </div>
      )}

      {picking === "outfits" && (
        <Sheet title="Add outfits" onClose={() => setPicking(null)}>
          {outfits.length === 0 ? (
            <p className="g">
              No outfits yet.{" "}
              <button
                className="u"
                onClick={() => {
                  setPicking(null);
                  setBuilding({});
                }}
              >
                Create one
              </button>
            </p>
          ) : (
            <div className="tiles small">
              {outfits.map((o) => {
                const on = s.outfitIds.includes(o.id);
                return (
                  <button key={o.id} className={`tile${on ? " cur" : ""}`} onClick={() => toggle("outfitIds", o.id)}>
                    <Cover all pieces={o.pieces} empty="No pieces" />
                    {on && (
                      <div className="row">
                        <span className="g">In suitcase</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Sheet>
      )}

      {building && (
        <OutfitModal
          title={building.outfit ? "Edit outfit" : `New outfit · ${s.name}`}
          onClose={() => setBuilding(null)}
          pieces={closet}
          categories={categories}
          outfit={building.outfit}
          suitcase={{ id: s.id, name: s.name, pieceIds: s.pieceIds }}
        />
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
