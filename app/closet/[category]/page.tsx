import Link from "next/link";
import { notFound } from "next/navigation";
import { fromSlug, slug } from "@/lib/categories";
import { listCategories } from "@/lib/category-store";
import { inCloset, listPieces } from "@/lib/store";
import CategoryItems from "./category-items";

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
          <CategoryItems
            title={
              <>
                {category} <span className="g">{pieces.length}</span>
              </>
            }
            pieces={pieces}
            categories={categories}
          />
          {pieces.length === 0 && (
            <p className="g">
              Nothing here yet. <Link href="/" className="u">Upload photos</Link>
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
