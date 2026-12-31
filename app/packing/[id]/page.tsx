import { notFound } from "next/navigation";
import { listCategories } from "@/lib/category-store";
import { outfits, suitcases } from "@/lib/plans";
import { inCloset, listPieces, type Piece } from "@/lib/store";
import SuitcaseView from "./suitcase-view";

export const dynamic = "force-dynamic";

export default async function SuitcasePage({ params }: { params: Promise<{ id: string }> }) {
  const suitcase = await suitcases.get((await params).id);
  if (!suitcase) notFound();
  const [fits, pieces, categories] = await Promise.all([outfits.list(), listPieces(), listCategories()]);
  const closet = pieces.filter(inCloset);
  const byId = new Map(closet.map((p) => [p.id, p]));
  const looks = fits
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((o) => ({ ...o, pieces: o.pieceIds.map((id) => byId.get(id)).filter((p): p is Piece => !!p) }));
  return <SuitcaseView suitcase={suitcase} outfits={looks} closet={closet} categories={categories} />;
}
