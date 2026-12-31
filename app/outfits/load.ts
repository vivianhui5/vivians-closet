import { listCategories } from "@/lib/category-store";
import { events } from "@/lib/plans";
import { inCloset, listPieces } from "@/lib/store";
import { fmt } from "@/lib/dates";

// Everything the outfit builder needs; ?event=<id> means "make an outfit for this calendar event".
export async function loadBuilder(eventId?: string) {
  const [pieces, categories, event] = await Promise.all([
    listPieces(),
    listCategories(),
    eventId ? events.get(eventId) : undefined,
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
  };
}
