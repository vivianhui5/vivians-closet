"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cleanName, slug } from "@/lib/categories";
import { fileUrl } from "@/lib/file-url";
import type { Piece } from "@/lib/store";
import CategorySelect from "../category-select";
import { hasFiles, useUpload } from "../use-upload";

async function call(id: string, method: string, body?: object) {
  const res = await fetch(`/api/pieces/${id}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Something went wrong (error ${res.status}).`);
  return json;
}

export default function ReviewList({
  pieces,
  categories,
  hasKey,
}: {
  pieces: Piece[];
  categories: string[];
  hasKey: boolean;
}) {
  const router = useRouter();
  const upload = useUpload();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<Record<string, string>>({}); // id -> "redo" | "move" | "remove"
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState<Record<string, string>>({}); // category picked, before the refresh lands
  const [naming, setNaming] = useState<string | null>(null); // piece id whose new-category box is open

  const processing = pieces.filter((p) => p.status === "processing");
  const ready = pieces.filter((p) => p.status === "review");

  // Check back every few seconds while the AI is working.
  useEffect(() => {
    if (!processing.length) return;
    const t = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(t);
  }, [processing.length, router]);

  const act = async (p: Piece, kind: string, fn: () => Promise<unknown>) => {
    setBusy((b) => ({ ...b, [p.id]: kind }));
    setErrors((e) => ({ ...e, [p.id]: "" }));
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setErrors((x) => ({ ...x, [p.id]: (e as Error).message }));
    } finally {
      setBusy((b) => {
        const next = { ...b };
        delete next[p.id];
        return next;
      });
    }
  };

  const save = (p: Piece, change: Partial<Piece>) => act(p, "save", () => call(p.id, "PATCH", change));

  const pick = (p: Piece, category: string) => {
    setChosen((c) => ({ ...c, [p.id]: category }));
    save(p, { category });
  };

  // Create a category (or reuse one with the same name) and file the piece under it.
  const newCategory = (p: Piece, raw: string) => {
    const name = cleanName(raw);
    setNaming(null);
    if (!name) return;
    const existing = categories.find((c) => slug(c) === slug(name));
    if (existing) return pick(p, existing);
    setChosen((c) => ({ ...c, [p.id]: name }));
    act(p, "save", async () => {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `Couldn't add that category (error ${res.status}).`);
      await call(p.id, "PATCH", { category: name });
    });
  };
  const toCloset = (p: Piece) => act(p, "move", () => call(p.id, "PATCH", { status: "closet" }));
  const [noting, setNoting] = useState<string | null>(null); // piece id whose redo box is open
  const redo = (p: Piece, note = "") => {
    setNoting(null);
    act(p, "redo", () => call(p.id, "POST", { note }));
  };
  const remove = (p: Piece) => act(p, "remove", () => call(p.id, "DELETE"));
  const categoryOf = (p: Piece) => chosen[p.id] ?? p.category;
  const canAdd = (p: Piece) => Boolean(p.image && categoryOf(p));
  const allToCloset = () => Promise.all(ready.filter(canAdd).map(toCloset));

  const uploading = upload.progress.total > 0;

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
        <span className="title">
          To review <span className="g">{ready.length}</span>
          {(processing.length > 0 || uploading) && (
            <span className="g">
              {" "}
              · {uploading
                ? `uploading ${upload.progress.done + 1} of ${upload.progress.total}`
                : `polishing ${processing.length}`}
            </span>
          )}
        </span>
        <span className="tools">
          {ready.some(canAdd) && (
            <button className="g link" onClick={allToCloset}>
              Add all to closet
            </button>
          )}
          <button onClick={upload.pick}>Upload photos</button>
        </span>
      </div>

      {!hasKey && (
        <p className="notice">Add your Gemini API key to <code>.env.local</code> and restart the app to start adding pieces.</p>
      )}
      {upload.error && <p className="notice">{upload.error}</p>}

      {pieces.length === 0 ? (
        <button className="drop" onClick={upload.pick}>
          <div>
            Drop photos here
            <br />
            <span className="g">or tap to choose · they&apos;re polished one at a time, then wait here for you</span>
          </div>
        </button>
      ) : (
        <div className="cards">
          {pieces.map((p) => {
            const working = p.status === "processing";
            const b = busy[p.id];
            return (
              <div className="card" key={p.id}>
                {p.image && b !== "redo" ? (
                  <div className="ph">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fileUrl(p.image)} alt={p.name} />
                  </div>
                ) : (
                  <div className={`ph raw${working || b === "redo" ? " working" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={fileUrl(p.original)} alt="" />
                    {(working || b === "redo") && <div className="bar" />}
                  </div>
                )}
                <div className="meta">
                  {working ? (
                    <span className="g">{processing[0]?.id === p.id ? "Polishing" : "Waiting"}</span>
                  ) : (
                    <>
                      <label className="field">
                        <input
                          defaultValue={p.name}
                          aria-label="Name"
                          placeholder="Name"
                          onFocus={(e) => e.currentTarget.select()}
                          onBlur={(e) => {
                            const v = e.target.value.trim();
                            if (v && v !== p.name) save(p, { name: v });
                            else e.target.value = p.name;
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") e.currentTarget.blur();
                            if (e.key === "Escape") {
                              e.currentTarget.value = p.name;
                              e.currentTarget.blur();
                            }
                          }}
                        />
                      </label>
                      <label className="field color">
                          <span className="g">Colour</span>
                          <input
                            defaultValue={p.color}
                            aria-label="Colour"
                            placeholder="Colour"
                            maxLength={30}
                            onBlur={(e) => {
                              const v = e.target.value.trim();
                              if (v !== p.color) save(p, { color: v });
                            }}
                            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                          />
                        </label>
                      {naming === p.id ? (
                        <label className="field">
                          <input
                            autoFocus
                            placeholder="New category name"
                            maxLength={30}
                            defaultValue={p.suggestedCategory ?? ""}
                            onFocus={(e) => e.currentTarget.select()}
                            onKeyDown={(e) => {
                              if (e.key === "Escape") e.currentTarget.value = "";
                              if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur();
                            }}
                            onBlur={(e) => newCategory(p, e.currentTarget.value)}
                          />
                        </label>
                      ) : (
                        <CategorySelect
                          value={categoryOf(p)}
                          categories={categories}
                          onPick={(c) => pick(p, c)}
                          onNew={() => setNaming(p.id)}
                        />
                      )}
                      {!categoryOf(p) && p.suggestedCategory && naming !== p.id && (
                        <button className="suggest" onClick={() => newCategory(p, p.suggestedCategory!)}>
                          None fit · add &ldquo;{p.suggestedCategory}&rdquo;
                        </button>
                      )}
                    </>
                  )}
                  {(errors[p.id] || p.error) && <span className="err">{errors[p.id] || p.error}</span>}
                  {!working && noting === p.id && (
                    <form
                      className="redo"
                      onSubmit={(e) => {
                        e.preventDefault();
                        redo(p, new FormData(e.currentTarget).get("note") as string);
                      }}
                    >
                      <textarea
                        name="note"
                        autoFocus
                        rows={2}
                        maxLength={300}
                        placeholder="What should change? e.g. keep it charcoal, not black"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            e.currentTarget.form?.requestSubmit();
                          }
                          if (e.key === "Escape") setNoting(null);
                        }}
                      />
                      <div className="actions">
                        <button type="submit" className="add">Redo</button>
                        <button type="button" onClick={() => setNoting(null)}>Cancel</button>
                      </div>
                    </form>
                  )}
                  {!working && noting !== p.id && (
                    <div className="actions">
                      {p.image && (
                        <button
                          className="add"
                          onClick={() => toCloset(p)}
                          disabled={!!b || !categoryOf(p)}
                          title={categoryOf(p) ? undefined : "Choose a category first"}
                        >
                          Add to closet
                        </button>
                      )}
                      <button onClick={() => setNoting(noting === p.id ? null : p.id)} disabled={!!b}>
                        Redo
                      </button>
                      <button onClick={() => remove(p)} disabled={!!b}>
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {pieces.length > 0 && (
        <p className="g foot">
          Drop more photos anywhere on this page. <Link href="/" className="u">Back to closet</Link>
        </p>
      )}
    </main>
  );
}
