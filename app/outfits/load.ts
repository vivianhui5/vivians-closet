import { listCategories } from "@/lib/category-store";
import { events, outfits, suitcases, suitcasePieceIds } from "@/lib/plans";
import { inCloset, listPieces } from "@/lib/store";
import { fmt } from "@/lib/dates";

// Everything the outfit builder needs.
// ?event=<id>: make an outfit for that calendar event. ?suitcase=<id>: build from (and into) that suitcase.
export async function loadBuilder({ eventId, suitcaseId }: { eventId?: string; suitcaseId?: string } = {}) {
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
          label: `${event.title} · ${fmt(event.date, { weekday: "long", month: "long", day: "numeric" })}${event.time ? `, ${event.time}` : ""}`,
        }
      : undefined,
    suitcase: suitcase ? { id: suitcase.id, name: suitcase.name, pieceIds: suitcasePieceIds(suitcase, fits) } : undefined,
  };
}
