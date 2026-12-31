import Link from "next/link";
import { addDays, fmt, iso, parse } from "@/lib/dates";
import { events, outfits } from "@/lib/plans";
import { inCloset, listPieces, type Piece } from "@/lib/store";
import PieceImage from "../piece-image";

export const dynamic = "force-dynamic";

const RECENT = 60; // days that count as "worn lately"

const ago = (date: string, today: string) => {
  const days = Math.round((parse(today).getTime() - parse(date).getTime()) / 86_400_000);
  if (days === 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  return fmt(date, { month: "short", day: "numeric", year: "numeric" });
};

// What you wore comes from past calendar events with an outfit on them (once per piece per day).
export default async function StatsPage() {
  const today = iso(new Date());
  const [evs, fits, all] = await Promise.all([events.list(), outfits.list(), listPieces()]);
  const closet = all.filter(inCloset);
  const fitById = new Map(fits.map((o) => [o.id, o]));

  const worn = new Map<string, Set<string>>(); // piece id -> days worn
  for (const e of evs) {
    if (!e.date || e.date > today || !e.outfitId) continue; // skip the unplanned bank
    for (const id of fitById.get(e.outfitId)?.pieceIds ?? []) {
      if (!worn.has(id)) worn.set(id, new Set());
      worn.get(id)!.add(e.date);
    }
  }
  const stat = (p: Piece) => {
    const days = [...(worn.get(p.id) ?? [])].sort();
    return { piece: p, count: days.length, last: days.at(-1) ?? "" };
  };
  const stats = closet.map(stat);

  const most = stats
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, 8);
  const cutoff = addDays(today, -RECENT);
  const resting = stats
    .filter((s) => s.last < cutoff) // never worn ("") sorts first
    .sort((a, b) => a.last.localeCompare(b.last) || a.piece.createdAt.localeCompare(b.piece.createdAt))
    .slice(0, 12);
  const wornLately = stats.filter((s) => s.last >= cutoff).length;

  const Item = ({ s, line }: { s: (typeof stats)[number]; line: string }) => (
    <Link href={`/outfits?piece=${s.piece.id}`} title="See outfits with this piece">
      <PieceImage piece={s.piece} />
      <div className="nm">{s.piece.name}</div>
      <div className="g">{line}</div>
    </Link>
  );

  return (
    <main>
      <div className="h">
        <span>Stats</span>
      </div>
      <p className="g lede">
        {closet.length} pieces · {wornLately} worn in the last {RECENT} days. Counted from outfits on your{" "}
        <Link href="/calendar" className="u">
          calendar
        </Link>
        .
      </p>

      <div className="sec-h">
        <span>Worn most</span>
      </div>
      {most.length === 0 ? (
        <p className="g">Nothing yet. Put outfits on calendar events and they&apos;ll count once the day has passed.</p>
      ) : (
        <div className="items">
          {most.map((s) => (
            <Item key={s.piece.id} s={s} line={`${s.count} ${s.count === 1 ? "time" : "times"} · last ${ago(s.last, today)}`} />
          ))}
        </div>
      )}

      <div className="sec-h">
        <span>Not worn in a while</span>
        <span className="g">{RECENT}+ days</span>
      </div>
      {resting.length === 0 ? (
        <p className="g">You&apos;ve worn everything lately.</p>
      ) : (
        <div className="items">
          {resting.map((s) => (
            <Item key={s.piece.id} s={s} line={s.last ? `Last worn ${ago(s.last, today)}` : "Never worn"} />
          ))}
        </div>
      )}
    </main>
  );
}
