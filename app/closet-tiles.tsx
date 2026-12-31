"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { slug } from "@/lib/categories";
import type { Piece } from "@/lib/store";
import Cover from "./cover";
import { hasFiles, useUpload } from "./use-upload";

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
  const [over, setOver] = useState(false);

  // While photos are being polished, check back so "To review" appears when they're done.
  useEffect(() => {
    if (!processing) return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [processing, router]);
  const [order, setOrder] = useState(categories);
  const [arranging, setArranging] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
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

  const move = (c: string, by: number) => {
    const i = order.indexOf(c);
    const j = i + by;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    saveOrder(next);
  };

  const dropOn = (target: string) => {
    if (!dragged || dragged === target) return;
    const next = order.filter((c) => c !== dragged);
    next.splice(next.indexOf(target) + (order.indexOf(dragged) < order.indexOf(target) ? 1 : 0), 0, dragged);
    setDragged(null);
    saveOrder(next);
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
          <button onClick={upload.pick}>Upload photos</button>
        </span>
      </div>

      {(status || upload.error) && (
        <div className="inbox">
          {status && <span className="g">{status}</span>}
          {upload.error && <span className="err">{upload.error}</span>}
        </div>
      )}

      <div className={`tiles${arranging ? " arranging" : ""}`}>
        {order.map((c, i) => {
          const { cover, count } = byCat[c] ?? { cover: [], count: 0 };
          const row = (
            <div className="row">
              <span>{c}</span>
              <span className="g">{count}</span>
            </div>
          );
          if (!arranging && !count)
            return (
              <button key={c} className="tile" onClick={upload.pick}>
                <Cover pieces={cover} />
                {row}
              </button>
            );
          if (!arranging)
            return (
              <Link key={c} href={`/closet/${slug(c)}`}>
                <Cover pieces={cover} />
                {row}
              </Link>
            );
          return (
            <div
              key={c}
              draggable
              onDragStart={(e) => (e.stopPropagation(), setDragged(c))}
              onDragEnd={() => setDragged(null)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                if (hasFiles(e)) return;
                e.stopPropagation();
                dropOn(c);
              }}
              className={dragged === c ? "dragging" : ""}
            >
              <Cover pieces={cover} />
              {row}
              <div className="arrange">
                <button onClick={() => move(c, -1)} disabled={i === 0} aria-label={`Move ${c} earlier`}>
                  ←
                </button>
                <button onClick={() => move(c, 1)} disabled={i === order.length - 1} aria-label={`Move ${c} later`}>
                  →
                </button>
                {count === 0 && (
                  <button className="rm" onClick={() => remove(c)}>
                    Remove
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {!arranging &&
          (adding ? (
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
        <button className="g link" onClick={() => (setArranging(!arranging), setError(""))}>
          {arranging ? <span className="ink">Done arranging</span> : "Arrange"}
        </button>
        {error && !adding && <span className="err">{error}</span>}
      </div>
    </main>
  );
}
