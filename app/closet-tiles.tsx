"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { slug } from "@/lib/categories";
import type { Piece } from "@/lib/store";
import Cover from "./cover";
import Sheet from "./sheet";
import { hasFiles, useUpload } from "./use-upload";
import { DensityPicker, useDensity } from "./tile-size";

type ByCat = Record<string, { cover: Piece[]; count: number }>;

async function send(method: string, body: unknown) {
  const res = await fetch("/api/categories", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Something went wrong (error ${res.status}).`);
  return json as string[];
}

export default function ClosetTiles({
  categories,
  byCat,
  total,
  processing,
}: {
  categories: string[];
  byCat: ByCat;
  total: number;
  processing: number;
}) {
  const router = useRouter();
  const upload = useUpload();
  const { density, choose } = useDensity("closet-density");
  const [over, setOver] = useState(false);

  // While photos are being polished, check back so "To review" appears when they're done.
  useEffect(() => {
    if (!processing) return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [processing, router]);
  const [order, setOrder] = useState(categories);
  const [arranging, setArranging] = useState(false);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const saveOrder = (next: string[]) => {
    const before = order;
    setOrder(next);
    send("PUT", { order: next }).catch((e) => {
      setOrder(before);
      setError(e.message);
    });
  };

  const remove = (c: string) =>
    send("DELETE", { name: c })
      .then((list) => {
        setOrder(list);
        router.refresh();
      })
      .catch((e) => setError(e.message));

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setAdding(false);
    try {
      setOrder(await send("POST", { name }));
      setName("");
      setAdding(false);
      setError("");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const uploading = upload.progress.total > 0;
  const status = uploading
    ? `Uploading ${upload.progress.done + 1} of ${upload.progress.total}`
    : processing
      ? `Polishing ${processing} ${processing === 1 ? "photo" : "photos"}`
      : "";

  return (
    <main
      className={over ? "dropping" : ""}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setOver(false)}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setOver(false);
        upload.add(e.dataTransfer.files);
      }}
    >
      {upload.picker}
      <div className="h">
        <span>
          Closet <span className="g">{total}</span>
        </span>
        <span className="tools">
          <DensityPicker density={density} choose={choose} />
          <button onClick={upload.pick}>Upload photos</button>
        </span>
      </div>

      {(status || upload.error) && (
        <div className="inbox">
          {status && <span className="g">{status}</span>}
          {upload.error && <span className="err">{upload.error}</span>}
        </div>
      )}

      <div className={`tiles closet per-${density}`}>
        {order.map((c) => {
          const { cover, count } = byCat[c] ?? { cover: [], count: 0 };
          const row = (
            <div className="row">
              <span>{c}</span>
              <span className="g">{count}</span>
            </div>
          );
          return count ? (
            <Link key={c} href={`/closet/${slug(c)}`}>
              <Cover pieces={cover} />
              {row}
            </Link>
          ) : (
            <button key={c} className="tile" onClick={upload.pick}>
              <Cover pieces={cover} />
              {row}
            </button>
          );
        })}
        {(adding ? (
            <form className="cover one new-trip" onSubmit={add}>
              <div>
                <label className="field">
                  <input
                    autoFocus
                    value={name}
                    placeholder="Category name"
                    maxLength={30}
                    onChange={(e) => (setName(e.target.value), setError(""))}
                    onKeyDown={(e) => e.key === "Escape" && (setAdding(false), setName(""), setError(""))}
                  />
                </label>
                {error && <span className="err">{error}</span>}
                <div className="actions">
                  <button type="submit" className="u">
                    Add
                  </button>
                  <button type="button" className="g" onClick={() => (setAdding(false), setName(""), setError(""))}>
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <button className="tile" onClick={() => setAdding(true)}>
              <div className="cover one">
                <div className="empty">+ Add category</div>
              </div>
            </button>
          ))}
      </div>

      <div className="add-cat">
        <button className="g link" onClick={() => (setArranging(true), setError(""))}>
          Arrange
        </button>
        {error && !adding && !arranging && <span className="err">{error}</span>}
      </div>

      {arranging && (
        <Arrange
          order={order}
          counts={Object.fromEntries(order.map((c) => [c, byCat[c]?.count ?? 0]))}
          covers={byCat}
          error={error}
          onOrder={saveOrder}
          onRemove={remove}
          onClose={() => (setArranging(false), setError(""))}
        />
      )}
    </main>
  );
}

// Reorder the closet: small tiles you drag (or move with the arrow keys). Saves as soon as you let go.
function Arrange({
  order,
  counts,
  covers,
  error,
  onOrder,
  onRemove,
  onClose,
}: {
  order: string[];
  counts: Record<string, number>;
  covers: ByCat;
  error: string;
  onOrder: (next: string[]) => void;
  onRemove: (c: string) => void;
  onClose: () => void;
}) {
  const [list, setList] = useState(order);
  useEffect(() => setList(order), [order]);
  const [dragged, setDragged] = useState<string | null>(null);

  // While dragging, the list rearranges live under the pointer.
  const moveTo = (c: string, target: string) => {
    if (c === target) return;
    setList((l) => {
      const next = l.filter((x) => x !== c);
      next.splice(l.indexOf(target), 0, c);
      return next;
    });
  };
  const commit = (next: string[]) => next.join("\n") !== order.join("\n") && onOrder(next);

  const nudge = (c: string, by: number) => {
    const i = list.indexOf(c);
    const j = i + by;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
    commit(next);
  };

  return (
    <Sheet title="Arrange your closet" onClose={onClose}>
      {error && <p className="err">{error}</p>}
      <div className="arrange-grid">
        {list.map((c) => (
          <div
            key={c}
            className={`arr${dragged === c ? " dragging" : ""}`}
            draggable
            tabIndex={0}
            aria-label={`${c}. Drag, or use the arrow keys, to move it.`}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", c);
              setDragged(c);
            }}
            onDragEnter={() => dragged && moveTo(dragged, c)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            onDragEnd={() => {
              setDragged(null);
              commit(list);
            }}
            onKeyDown={(e) => {
              const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
              if (!by) return;
              e.preventDefault();
              nudge(c, by);
            }}
          >
            <Cover pieces={covers[c]?.cover ?? []} empty="" />
            <div className="row">
              <span>{c}</span>
              {counts[c] ? (
                <span className="g">{counts[c]}</span>
              ) : (
                <button className="g link" onClick={() => onRemove(c)}>
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  );
}
