"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, fmt } from "@/lib/dates";
import { byOrder } from "@/lib/event-order";
import type { CalEvent, Outfit } from "@/lib/plans";
import type { Piece } from "@/lib/store";
import Cover from "../cover";
import OutfitModal from "../outfit-modal";
import Sheet from "../sheet";
import { PlacePicker, Weather, usePlace, useWeather } from "./weather";

type Look = Outfit & { pieces: Piece[] };
const BANK = ""; // entries with no day sit in the unplanned bank

async function api(url: string, method: string, body?: object) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Something went wrong (error ${res.status}).`);
  return json;
}

const range = (start: string) => {
  const end = addDays(start, 6);
  const a = fmt(start, { month: "long", day: "numeric" });
  const b = fmt(end, start.slice(0, 7) === end.slice(0, 7) ? { day: "numeric" } : { month: "long", day: "numeric" });
  return `${a} – ${b}`;
};
const dayName = (d: string) => (d ? fmt(d, { weekday: "long", month: "short", day: "numeric" }) : "Unplanned");

export default function CalendarWeek({
  start,
  today,
  entries: initial,
  outfits,
  closet,
  categories,
}: {
  closet: Piece[];
  categories: string[];
  start: string;
  today: string;
  entries: CalEvent[];
  outfits: Look[];
}) {
  const router = useRouter();
  const [entries, setEntries] = useState(initial);
  useEffect(() => setEntries(initial), [initial]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<{ key: string; index: number } | null>(null);
  const [adding, setAdding] = useState<string | null>(null); // day (or BANK) we're adding an outfit to
  const [open, setOpen] = useState<CalEvent | null>(null);
  // The outfit builder modal: a new outfit for a day, or an existing one to edit.
  const [building, setBuilding] = useState<{ planDate?: string; outfit?: Outfit; event?: CalEvent } | null>(null);
  const [error, setError] = useState("");

  const looks = new Map(outfits.map((o) => [o.id, o]));
  const where = usePlace();
  const weather = useWeather(where.place, start);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const listFor = (key: string) => entries.filter((e) => e.date === key).sort(byOrder);

  const run = async (fn: () => Promise<unknown>) => {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
    router.refresh();
  };

  /* ---------- drag and drop ---------- */

  // Where in a day's column the pointer is: before the first entry whose middle is below it.
  const indexAt = (list: HTMLElement, y: number) => {
    const items = [...list.querySelectorAll<HTMLElement>("[data-entry]")].filter((el) => el.dataset.entry !== dragging);
    const i = items.findIndex((el) => {
      const r = el.getBoundingClientRect();
      return y < r.top + r.height / 2;
    });
    return i === -1 ? items.length : i;
  };

  const over = (key: string) => (e: React.DragEvent<HTMLElement>) => {
    if (!dragging) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    const index = key === BANK ? listFor(BANK).filter((x) => x.id !== dragging).length : indexAt(e.currentTarget, e.clientY);
    if (dropAt?.key !== key || dropAt.index !== index) setDropAt({ key, index });
  };

  const drop = (key: string) => (e: React.DragEvent) => {
    e.preventDefault();
    const id = dragging;
    const at = dropAt;
    setDragging(null);
    setDropAt(null);
    if (!id || !at || at.key !== key) return;
    const moving = entries.find((x) => x.id === id);
    if (!moving) return;

    // New order for the day it left and the day it lands in.
    const target = listFor(key).filter((x) => x.id !== id);
    target.splice(at.index, 0, { ...moving, date: key });
    const source = moving.date === key ? [] : listFor(moving.date).filter((x) => x.id !== id);
    const placed = new Map<string, { date: string; order: number }>();
    target.forEach((x, i) => placed.set(x.id, { date: key, order: i }));
    source.forEach((x, i) => placed.set(x.id, { date: moving.date, order: i }));

    const moves = [...placed].filter(([eid, m]) => {
      const was = entries.find((x) => x.id === eid)!;
      return was.date !== m.date || was.order !== m.order;
    });
    if (!moves.length) return;
    setEntries((all) => all.map((x) => (placed.has(x.id) ? { ...x, ...placed.get(x.id)! } : x)));
    run(() => api("/api/events", "PUT", { moves: moves.map(([eid, m]) => ({ id: eid, ...m })) }));
  };

  const entry = (ev: CalEvent) => {
    const look = ev.outfitId ? looks.get(ev.outfitId) : undefined;
    return (
      <div
        key={ev.id}
        className={`entry${dragging === ev.id ? " dragging" : ""}`}
        data-entry={ev.id}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", ev.id);
          e.dataTransfer.effectAllowed = "move";
          setDragging(ev.id);
        }}
        onDragEnd={() => (setDragging(null), setDropAt(null))}
        onClick={() => setOpen(ev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && setOpen(ev)}
        aria-label={`${ev.title || "Outfit"}: ${look?.pieces.map((p) => p.name).join(", ") || "no pieces"}. Drag to move, or open to edit.`}
      >
        {ev.title && <div className="label">{ev.title}</div>}
        <Cover all pieces={look?.pieces ?? []} empty="Choose outfit" />
      </div>
    );
  };

  const line = (k: string, i: number) =>
    dropAt?.key === k && dropAt.index === i ? <div className="drop-line" /> : null;

  return (
    <main className={dragging ? "is-dragging" : ""}>
      <div className="h">
        <span className="tools">
          <span>{range(start)}</span>
          <PlacePicker {...where} />
        </span>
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
          // Drop positions count the entries that stay put (not the one being dragged).
          const rest = listFor(d).filter((x) => x.id !== dragging);
          return (
            <section
              key={d}
              className={`day${d === today ? " today" : ""}${d < today ? " past" : ""}${dropAt?.key === d ? " over" : ""}`}
              onDragOver={over(d)}
              onDrop={drop(d)}
            >
              <div className="d">
                <span className="dn">
                  {fmt(d, { weekday: "short" })} {fmt(d, { day: "numeric" })}
                </span>
                {d === today && <span className="g">Today</span>}
                <Weather w={weather[d]} />
              </div>
              {listFor(d).map((ev) => (
                <div key={ev.id}>
                  {ev.id !== dragging && line(d, rest.indexOf(ev))}
                  {entry(ev)}
                </div>
              ))}
              {line(d, rest.length)}
              <button className="g link add" onClick={() => setAdding(d)}>
                + Outfit
              </button>
            </section>
          );
        })}
      </div>

      <section
        className={`bank${dropAt?.key === BANK ? " over" : ""}`}
        onDragOver={over(BANK)}
        onDrop={drop(BANK)}
      >
        <div className="sec-h">
          <span>
            Unplanned <span className="g">{listFor(BANK).length || ""}</span>
          </span>
        </div>
        <div className="bank-row">
          {listFor(BANK).map(entry)}
          <button className="tile" onClick={() => setAdding(BANK)}>
            <div className="cover one">
              <div className="empty">+ Outfit</div>
            </div>
          </button>
        </div>
      </section>

      {adding !== null && (
        <Sheet title={`Add an outfit · ${dayName(adding)}`} onClose={() => setAdding(null)}>
          <div className="tiles small">
            <button
              className="tile"
              onClick={() => {
                setBuilding({ planDate: adding });
                setAdding(null);
              }}
            >
              <Cover pieces={[]} empty="+ New outfit" />
            </button>
            {outfits.map((o) => (
              <button
                key={o.id}
                className="tile"
                onClick={() => {
                  const date = adding;
                  setAdding(null);
                  run(() => api("/api/events", "POST", { date, outfitId: o.id }));
                }}
              >
                <Cover all pieces={o.pieces} empty="No pieces" />
              </button>
            ))}
          </div>
        </Sheet>
      )}

      {open && (
        <EntrySheet
          ev={open}
          outfits={outfits}
          onClose={() => setOpen(null)}
          onSave={(patch) => {
            setOpen(null);
            run(() => api(`/api/events/${open.id}`, "PATCH", patch));
          }}
          onRemove={() => {
            setOpen(null);
            run(() => api(`/api/events/${open.id}`, "DELETE"));
          }}
          onBuild={() => {
            const outfit = open.outfitId ? looks.get(open.outfitId) : undefined;
            setBuilding(outfit ? { outfit } : { event: open });
            setOpen(null);
          }}
        />
      )}

      {building && (
        <OutfitModal
          title={building.outfit ? "Edit outfit" : `New outfit · ${dayName(building.event?.date ?? building.planDate ?? "")}`}
          onClose={() => setBuilding(null)}
          pieces={closet}
          categories={categories}
          outfit={building.outfit}
          planDate={building.planDate}
          event={building.event && { id: building.event.id, date: building.event.date, label: building.event.title || dayName(building.event.date) }}
        />
      )}
    </main>
  );
}

// Open an outfit on the calendar: label it, swap the outfit, move it (handy on a phone), or remove it.
function EntrySheet({
  ev,
  outfits,
  onClose,
  onSave,
  onRemove,
  onBuild,
}: {
  onBuild: () => void;
  ev: CalEvent;
  outfits: Look[];
  onClose: () => void;
  onSave: (patch: Partial<CalEvent>) => void;
  onRemove: () => void;
}) {
  const [title, setTitle] = useState(ev.title);
  const [date, setDate] = useState(ev.date);
  const close = () => {
    const patch: Partial<CalEvent> = {};
    if (title.trim() !== ev.title) patch.title = title;
    if (date !== ev.date) patch.date = date;
    if (Object.keys(patch).length) onSave(patch);
    else onClose();
  };
  return (
    <Sheet title={dayName(ev.date)} onClose={close}>
      <div className="entry-edit">
        <label className="field">
          <span className="g">Label</span>
          <input
            value={title}
            placeholder="Optional, e.g. Dinner"
            maxLength={60}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && close()}
          />
        </label>
        <label className="field">
          <span className="g">Day</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <span className="tools">
          {ev.date && (
            <button className="g link" onClick={() => onSave({ date: "" })}>
              Move to unplanned
            </button>
          )}
          <button className="g link" onClick={onRemove}>
            Remove from calendar
          </button>
        </span>
      </div>
      <div className="sec-h">
        <span>Outfit</span>
        <button className="g link" onClick={onBuild}>
          {ev.outfitId ? "Edit this outfit" : "New outfit"}
        </button>
      </div>
      <div className="tiles small">
        {outfits.map((o) => (
          <button
            key={o.id}
            className={`tile${o.id === ev.outfitId ? " cur" : ""}`}
            onClick={() => (o.id === ev.outfitId ? close() : onSave({ outfitId: o.id }))}
          >
            <Cover all pieces={o.pieces} empty="No pieces" />
            {o.id === ev.outfitId && (
              <div className="row">
                <span className="g">Wearing</span>
              </div>
            )}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
