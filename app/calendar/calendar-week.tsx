"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, fmt } from "@/lib/dates";
import type { CalEvent, Outfit } from "@/lib/plans";
import type { Piece } from "@/lib/store";
import Cover from "../cover";

type Look = Outfit & { pieces: Piece[] };

async function api(url: string, method: string, body?: object) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Something went wrong.");
  return json;
}

// Usual start times for common events.
const USUAL: [RegExp, string][] = [
  [/\bwork\b/i, "09:00"],
  [/\bdinner\b/i, "18:00"],
  [/\b(going|go|night) out\b/i, "20:00"],
];
const usualTime = (title: string) => USUAL.find(([re]) => re.test(title))?.[1] ?? "";

const range = (start: string) => {
  const end = addDays(start, 6);
  const a = fmt(start, { month: "long", day: "numeric" });
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const b = fmt(end, sameMonth ? { day: "numeric" } : { month: "long", day: "numeric" });
  return `${a} – ${b}`;
};

export default function CalendarWeek({
  start,
  today,
  events,
  outfits,
}: {
  start: string;
  today: string;
  events: CalEvent[];
  outfits: Look[];
}) {
  const router = useRouter();
  const [adding, setAdding] = useState<string | null>(null); // date with the new-event form open
  const [choosing, setChoosing] = useState<CalEvent | null>(null);
  const [error, setError] = useState("");
  const looks = new Map(outfits.map((o) => [o.id, o]));
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  const run = async (fn: () => Promise<unknown>) => {
    setError("");
    try {
      await fn();
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const addEvent = (date: string, form: HTMLFormElement) => {
    const data = new FormData(form);
    const title = String(data.get("title") ?? "").trim();
    setAdding(null);
    if (!title) return;
    run(() => api("/api/events", "POST", { date, title, time: data.get("time") ?? "" }));
  };

  const wear = (ev: CalEvent, outfitId: string | null) => {
    setChoosing(null);
    run(() => api(`/api/events/${ev.id}`, "PATCH", { outfitId }));
  };

  return (
    <main>
      <div className="h">
        <span>{range(start)}</span>
        <span className="tools">
          <Link className="g link" href={`/calendar?week=${addDays(start, -7)}`}>
            Previous
          </Link>
          {(today < start || today > addDays(start, 6)) && (
            <Link className="g link" href="/calendar">
              This week
            </Link>
          )}
          <Link className="g link" href={`/calendar?week=${addDays(start, 7)}`}>
            Next
          </Link>
        </span>
      </div>
      {error && <p className="notice">{error}</p>}

      <div className="week">
        {days.map((d) => {
          const dayEvents = events
            .filter((e) => e.date === d)
            .sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
          return (
            <section key={d} className={`day${d === today ? " today" : ""}${d < today ? " past" : ""}`}>
              <div className="d">
                <span>
                  {fmt(d, { weekday: "short" })} {fmt(d, { day: "numeric" })}
                </span>
                {d === today && <span className="g">Today</span>}
              </div>

              {dayEvents.map((ev) => {
                const look = ev.outfitId ? looks.get(ev.outfitId) : undefined;
                return (
                  <div className="ev" key={ev.id}>
                    <div className="t">
                      <span>
                        {ev.time && <span className="g">{ev.time} </span>}
                        {ev.title}
                      </span>
                      <button
                        className="x"
                        aria-label={`Remove ${ev.title}`}
                        onClick={() => confirm(`Remove "${ev.title}"?`) && run(() => api(`/api/events/${ev.id}`, "DELETE"))}
                      >
                        ×
                      </button>
                    </div>
                    {look ? (
                      <button className="look" onClick={() => setChoosing(ev)} aria-label={`Change outfit: ${look.name}`}>
                        <Cover all pieces={look.pieces} empty="No pieces" />
                        <span className="g nm">{look.name}</span>
                      </button>
                    ) : (
                      <button className="choose" onClick={() => setChoosing(ev)}>
                        Choose outfit
                      </button>
                    )}
                  </div>
                );
              })}

              {adding === d ? (
                <form
                  className="add-ev"
                  onSubmit={(e) => {
                    e.preventDefault();
                    addEvent(d, e.currentTarget);
                  }}
                  onKeyDown={(e) => e.key === "Escape" && setAdding(null)}
                >
                  <label className="field">
                    <input
                      name="title"
                      placeholder="Event, e.g. Dinner"
                      autoFocus
                      maxLength={60}
                      onChange={(e) => {
                        // Fill in a usual time for common events, unless you've set one yourself.
                        const time = e.currentTarget.form?.elements.namedItem("time") as HTMLInputElement | null;
                        if (time && !time.dataset.touched) time.value = usualTime(e.currentTarget.value);
                      }}
                    />
                  </label>
                  <label className="field">
                    <input
                      name="time"
                      type="time"
                      aria-label="Time (optional)"
                      onChange={(e) => (e.currentTarget.dataset.touched = e.currentTarget.value ? "1" : "")}
                    />
                  </label>
                  <div className="actions">
                    <button type="submit">Add</button>
                    <button type="button" className="g" onClick={() => setAdding(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button className="g link add" onClick={() => setAdding(d)}>
                  + Event
                </button>
              )}
            </section>
          );
        })}
      </div>

      {choosing && (
        <Chooser
          ev={choosing}
          outfits={outfits}
          onPick={(id) => wear(choosing, id)}
          onClose={() => setChoosing(null)}
        />
      )}
    </main>
  );
}

function Chooser({
  ev,
  outfits,
  onPick,
  onClose,
}: {
  ev: CalEvent;
  outfits: Look[];
  onPick: (id: string | null) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Choose an outfit" onClick={(e) => e.stopPropagation()}>
        <div className="h">
          <span>
            {ev.title}{" "}
            <span className="g">
              {fmt(ev.date, { weekday: "long", month: "long", day: "numeric" })}
              {ev.time && `, ${ev.time}`}
            </span>
          </span>
          <span className="tools">
            {ev.outfitId && (
              <button className="g link" onClick={() => onPick(null)}>
                Take off outfit
              </button>
            )}
            <button onClick={onClose}>Close</button>
          </span>
        </div>
        <div className="tiles small">
          <Link href={`/outfits/new?event=${ev.id}`}>
            <Cover pieces={[]} empty="+ New outfit" />
            <div className="row">
              <span className="g">From your closet</span>
            </div>
          </Link>
          {outfits.map((o) => (
            <button key={o.id} className={`tile${o.id === ev.outfitId ? " cur" : ""}`} onClick={() => onPick(o.id)}>
              <Cover all pieces={o.pieces} empty="No pieces" />
              <div className="row">
                <span>{o.name}</span>
                {o.id === ev.outfitId && <span className="g">Wearing</span>}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
