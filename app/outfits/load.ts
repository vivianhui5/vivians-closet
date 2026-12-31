import { listCategories } from "@/lib/category-store";
import { events, isDate, outfits, suitcases, suitcasePieceIds } from "@/lib/plans";
import { inCloset, listPieces } from "@/lib/store";
import { fmt } from "@/lib/dates";

// Everything the outfit builder needs.
// ?event=<id>: make an outfit for that calendar event. ?suitcase=<id>: build from (and into) that suitcase.
// ?day=YYYY-MM-DD (or ?day= for the unplanned bank): put the new outfit on the calendar there.
export async function loadBuilder({
  eventId,
  suitcaseId,
  planDate,
}: { eventId?: string; suitcaseId?: string; planDate?: string } = {}) {
  const [pieces, categories, event, suitcase, fits] = await Promise.all([
    listPieces(),
    listCategories(),
    eventId ? events.get(eventId) : undefined,
    suitcaseId ? suitcases.get(suitcaseId) : undefined,
    outfits.list(),
  ]);
  return {
    pieces: pieces.filter(inCloset),
    categories,
    event: event
      ? {
          id: event.id,
          date: event.date,
          label: [event.title, event.date && fmt(event.date, { weekday: "long", month: "long", day: "numeric" })]
            .filter(Boolean)
            .join(" · "),
        }
      : undefined,
    planDate: planDate === undefined ? undefined : isDate(planDate) ? planDate : "",
    suitcase: suitcase ? { id: suitcase.id, name: suitcase.name, pieceIds: suitcasePieceIds(suitcase, fits) } : undefined,
  };
}
