import { listCategories } from "@/lib/category-store";
import { addDays, iso, weekStart } from "@/lib/dates";
import { byOrder, events, isDate, outfits } from "@/lib/plans";
import { inCloset, listPieces, type Piece } from "@/lib/store";
import CalendarWeek from "./calendar-week";

export const dynamic = "force-dynamic";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const { week } = await searchParams;
  const today = iso(new Date());
  const start = weekStart(isDate(week) ? week : today);
  const end = addDays(start, 6);
  const [evs, fits, pieces, categories] = await Promise.all([events.list(), outfits.list(), listPieces(), listCategories()]);
  const closet = pieces.filter(inCloset);
  const byId = new Map(closet.map((p) => [p.id, p]));
  // Each outfit with its pieces resolved (missing ones dropped).
  const looks = fits
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((o) => ({ ...o, pieces: o.pieceIds.map((id) => byId.get(id)).filter((p): p is Piece => !!p) }));
  return (
    <CalendarWeek
      start={start}
      today={today}
      entries={evs.filter((e) => e.date === "" || (e.date >= start && e.date <= end)).sort(byOrder)}
      outfits={looks}
      closet={closet}
      categories={categories}
    />
  );
}
