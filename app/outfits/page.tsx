import { iso } from "@/lib/dates";
import { events, outfits } from "@/lib/plans";
import { inCloset, listPieces, type Piece } from "@/lib/store";
import OutfitGrid from "./outfit-grid";

export const dynamic = "force-dynamic";

// The library is a history: every outfit you've worn (today or earlier), most recently worn first.
export default async function OutfitsPage({ searchParams }: { searchParams: Promise<{ piece?: string }> }) {
  const [all, pieces, evs] = await Promise.all([outfits.list(), listPieces(), events.list()]);
  const today = iso(new Date());
  const closet = pieces.filter(inCloset);
  const byId = new Map(closet.map((p) => [p.id, p]));
  const looks = all
    .map((o) => ({
      ...o,
      pieces: o.pieceIds.map((id) => byId.get(id)).filter((p): p is Piece => !!p),
      // Days it was worn, most recent first, with the label it had there.
      days: evs
        .filter((e) => e.outfitId === o.id && e.date && e.date <= today)
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((e) => ({ date: e.date, label: e.title })),
    }))
    .filter((o) => o.days.length > 0)
    .sort((a, b) => b.days[0].date.localeCompare(a.days[0].date));
  // Only pieces that are in at least one worn outfit are worth suggesting.
  const used = closet.filter((p) => looks.some((o) => o.pieces.some((x) => x.id === p.id)));
  return <OutfitGrid looks={looks} pieces={used} initialPiece={(await searchParams).piece} />;
}
