import Link from "next/link";
import { notFound } from "next/navigation";
import { fromSlug, slug } from "@/lib/categories";
import { listCategories } from "@/lib/category-store";
import { inCloset, listPieces } from "@/lib/store";
import PieceImage from "../../piece-image";

export const dynamic = "force-dynamic";

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const categories = await listCategories();
  const category = fromSlug(categories, (await params).category);
  if (!category) notFound();
  const pieces = (await listPieces()).filter((p) => inCloset(p) && p.category === category);

  return (
    <main>
      <div className="cat">
        <div className="list">
          <Link href="/" className="back">
            ← Closet
          </Link>
          {categories.map((c) => (
            <Link key={c} href={`/closet/${slug(c)}`} className={c === category ? "on" : ""}>
              {c}
            </Link>
          ))}
        </div>
        <div>
          <div className="h">
            <span>
              {category} <span className="g">{pieces.length}</span>
            </span>
          </div>
          {pieces.length === 0 ? (
            <p className="g">
              Nothing here yet. <Link href="/review" className="u">Upload photos</Link>
            </p>
          ) : (
            <div className="items">
              {pieces.map((p) => (
                <div key={p.id}>
                  <PieceImage piece={p} />
                  <div className="nm">{p.name}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
