"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Outfit } from "@/lib/plans";
import type { Piece } from "@/lib/store";
import { weekStart } from "@/lib/dates";
import Cover from "../cover";
import PieceImage from "../piece-image";

export default function OutfitBuilder({
  pieces,
  categories,
  outfit,
  event,
  suitcase,
}: {
  pieces: Piece[];
  categories: string[];
  outfit?: Outfit;
  event?: { id: string; date: string; label: string };
  suitcase?: { id: string; name: string; pieceIds: string[] };
}) {
  const router = useRouter();
  const byId = useMemo(() => new Map(pieces.map((p) => [p.id, p])), [pieces]);
  const [chosen, setChosen] = useState<string[]>(outfit?.pieceIds.filter((id) => byId.has(id)) ?? []);
  const [name, setName] = useState(outfit?.name ?? (event ? event.label.split(" · ")[0] : ""));
  const IN_SUITCASE = "In suitcase";
  const packable = suitcase ? pieces.filter((p) => suitcase.pieceIds.includes(p.id)) : [];
  const [filter, setFilter] = useState<string>(packable.length ? IN_SUITCASE : "All");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const back = event ? `/calendar?week=${weekStart(event.date)}` : suitcase ? `/packing/${suitcase.id}` : "/outfits";
  const shown =
    filter === "All" ? pieces : filter === IN_SUITCASE ? packable : pieces.filter((p) => p.category === filter);
  const selected = chosen.map((id) => byId.get(id)!).filter(Boolean);

  const toggle = (id: string) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  const save = async () => {
    setSaving(true);
    setError("");
    const res = await fetch(outfit ? `/api/outfits/${outfit.id}` : "/api/outfits", {
      method: outfit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, pieceIds: chosen, eventId: event?.id, suitcaseId: outfit ? undefined : suitcase?.id }),
    });
    if (!res.ok) {
      setError((await res.json()).error || "Couldn't save.");
      return setSaving(false);
    }
    router.push(back);
    router.refresh();
  };

  const remove = async () => {
    if (!outfit || !confirm(`Delete "${outfit.name}"? It will also come off any calendar events.`)) return;
    await fetch(`/api/outfits/${outfit.id}`, { method: "DELETE" });
    router.push("/outfits");
    router.refresh();
  };

  return (
    <main>
      <div className="h">
        <span>
          <Link href={back} className="g">
            ← {event ? "Calendar" : suitcase ? suitcase.name : "Outfits"}
          </Link>
        </span>
        {event && <span className="g">For {event.label}</span>}
        {suitcase && !outfit && <span className="g">Goes into {suitcase.name} and your outfits</span>}
      </div>

      <div className="builder">
        <aside>
          <Cover all pieces={selected} empty="Pick pieces from your closet" />
          <label className="field big">
            <input value={name} placeholder="Name this outfit" onChange={(e) => setName(e.target.value)} maxLength={60} />
          </label>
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
            {saving ? "Saving" : outfit ? "Save outfit" : event ? "Save and wear" : "Save outfit"}
          </button>
          {outfit && (
            <button className="g link del" onClick={remove}>
              Delete outfit
            </button>
          )}
        </aside>

        <section>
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
          {pieces.length === 0 ? (
            <p className="g">
              Your closet is empty. <Link href="/" className="u">Add some pieces first</Link>.
            </p>
          ) : (
            <div className="picker">
              {shown.map((p) => {
                const n = chosen.indexOf(p.id);
                return (
                  <button key={p.id} className={n >= 0 ? "sel" : ""} onClick={() => toggle(p.id)} aria-pressed={n >= 0}>
                    <PieceImage piece={p} />
                    {n >= 0 && <span className="num">{n + 1}</span>}
                    <span className="nm">{p.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
