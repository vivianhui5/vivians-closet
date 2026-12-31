"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Piece } from "@/lib/store";
import Cover from "../cover";
import PieceImage from "../piece-image";
import { SizePicker, useTileSize } from "../tile-size";

export default function OutfitBuilder({
  pieces,
  categories,
  event,
  suitcase,
  planDate,
  start,
  replaceId,
  onDone,
}: {
  planDate?: string;
  start?: string[]; // pieces to begin with when changing a day's or a suitcase's outfit
  replaceId?: string; // the outfit being changed there; saving swaps it out in that one spot
  onDone: () => void; // called after saving or deleting
  pieces: Piece[];
  categories: string[];
  event?: { id: string; date: string; label: string };
  suitcase?: { id: string; name: string; pieceIds: string[] };
}) {
  const router = useRouter();
  const byId = useMemo(() => new Map(pieces.map((p) => [p.id, p])), [pieces]);
  const [chosen, setChosen] = useState<string[]>((start ?? []).filter((id) => byId.has(id)));
  const IN_SUITCASE = "In suitcase";
  const packable = suitcase ? pieces.filter((p) => suitcase.pieceIds.includes(p.id)) : [];
  const [filter, setFilter] = useState<string>(packable.length ? IN_SUITCASE : "All");
  const [saving, setSaving] = useState(false);
  const tiles = useTileSize("builder-tile-size");
  const [error, setError] = useState("");

  const shown =
    filter === "All" ? pieces : filter === IN_SUITCASE ? packable : pieces.filter((p) => p.category === filter);
  const selected = chosen.map((id) => byId.get(id)!).filter(Boolean);

  const toggle = (id: string) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const save = async () => {
    setSaving(true);
    setError("");
    const res = await fetch("/api/outfits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pieceIds: chosen,
        eventId: event?.id,
        suitcaseId: suitcase?.id,
        planDate,
        replaceId,
      }),
    });
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error || `Couldn't save (error ${res.status}).`);
      return setSaving(false);
    }
    router.refresh();
    onDone();
  };

  return (
      <div className="builder">
        <aside>
          <Cover all pieces={selected} empty="Pick pieces from your closet" />
          {selected.length > 0 && (
            <ul className="plist">
              {selected.map((p) => (
                <li key={p.id}>
                  <PieceImage piece={p} />
                  <span>{p.name}</span>
                  <button className="g" onClick={() => toggle(p.id)} aria-label={`Remove ${p.name}`}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
          {error && <p className="err">{error}</p>}
          <button className="btn" onClick={save} disabled={saving || !chosen.length}>
            {saving ? "Saving" : event || planDate ? "Save and wear" : "Save outfit"}
          </button>
        </aside>

        <section>
          <div className="builder-bar">
            <div className="filters">
            {[...(packable.length ? [IN_SUITCASE] : []), "All", ...categories].map((c) => {
              const n = c === "All" ? pieces.length : c === IN_SUITCASE ? packable.length : pieces.filter((p) => p.category === c).length;
              if (!n && c !== "All") return null;
              return (
                <button key={c} className={filter === c ? "on" : ""} onClick={() => setFilter(c)}>
                  {c}
                </button>
              );
            })}
          </div>
            <SizePicker size={tiles.size} choose={tiles.choose} />
          </div>
          {pieces.length === 0 ? (
            <p className="g">
              Your closet is empty. <Link href="/" className="u">Add some pieces first</Link>.
            </p>
          ) : (
            <div className={`picker size-${tiles.size}`}>
              {shown.map((p) => {
                const n = chosen.indexOf(p.id);
                return (
                  <button
                    key={p.id}
                    className={n >= 0 ? "sel" : ""}
                    onClick={() => toggle(p.id)}
                    aria-pressed={n >= 0}
                    aria-label={p.name}
                    title={tiles.small ? p.name : undefined}
                  >
                    <PieceImage piece={p} />
                    {n >= 0 && <span className="num">{n + 1}</span>}
                    {!tiles.small && <span className="nm">{p.name}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
  );
}
