import { listCategories } from "@/lib/category-store";
import { inCloset, listPieces, type Piece } from "@/lib/store";
import ClosetTiles from "./closet-tiles";

export const dynamic = "force-dynamic";

export default async function Closet() {
  const [all, categories] = await Promise.all([listPieces(), listCategories()]);
  const pieces = all.filter(inCloset);
  const byCat: Record<string, { cover: Piece[]; count: number }> = {};
  for (const c of categories) {
    const inCat = pieces.filter((p) => p.category === c);
    byCat[c] = { cover: inCat.slice(0, 4), count: inCat.length };
  }
  return (
    <ClosetTiles
      categories={categories}
      byCat={byCat}
      total={pieces.length}
      processing={all.filter((p) => p.status === "processing").length}
    />
  );
}
