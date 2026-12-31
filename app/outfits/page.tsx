import Link from "next/link";
import { outfits } from "@/lib/plans";
import { inCloset, listPieces } from "@/lib/store";
import Cover from "../cover";

export const dynamic = "force-dynamic";

export default async function OutfitsPage() {
  const [all, pieces] = await Promise.all([outfits.list(), listPieces()]);
  const byId = new Map(pieces.filter(inCloset).map((p) => [p.id, p]));
  const list = all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <main>
      <div className="h">
        <span>
          Outfits <span className="g">{list.length}</span>
        </span>
        <Link href="/outfits/new">New outfit</Link>
      </div>
      <div className="tiles">
        {list.map((o) => {
          const ps = o.pieceIds.map((id) => byId.get(id)).filter((p) => p !== undefined);
          return (
            <Link key={o.id} href={`/outfits/${o.id}`}>
              <Cover all pieces={ps} empty="No pieces" />
              <div className="row">
                <span>{o.name}</span>
                <span className="g">{ps.length}</span>
              </div>
            </Link>
          );
        })}
        <Link href="/outfits/new">
          <Cover pieces={[]} empty="+ New outfit" />
        </Link>
      </div>
    </main>
  );
}
