import { outfits } from "@/lib/plans";
import { inCloset, listPieces, type Piece } from "@/lib/store";
import OutfitGrid from "./outfit-grid";

export const dynamic = "force-dynamic";

export default async function OutfitsPage({ searchParams }: { searchParams: Promise<{ piece?: string }> }) {
  const [all, pieces] = await Promise.all([outfits.list(), listPieces()]);
  const closet = pieces.filter(inCloset);
  const byId = new Map(closet.map((p) => [p.id, p]));
  const looks = all
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((o) => ({ ...o, pieces: o.pieceIds.map((id) => byId.get(id)).filter((p): p is Piece => !!p) }));
  // Only pieces that are in at least one outfit are worth suggesting.
  const used = closet.filter((p) => looks.some((o) => o.pieces.some((x) => x.id === p.id)));
  return <OutfitGrid looks={looks} pieces={used} initialPiece={(await searchParams).piece} />;
}
