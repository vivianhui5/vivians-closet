import Link from "next/link";
import { outfits, suitcases, suitcasePieceIds } from "@/lib/plans";
import { inCloset, listPieces, type Piece } from "@/lib/store";
import Cover from "../cover";
import NewSuitcase from "./new-suitcase";
import { tripDates } from "./trip-dates";

export const dynamic = "force-dynamic";

export default async function PackingPage() {
  const [all, fits, pieces] = await Promise.all([suitcases.list(), outfits.list(), listPieces()]);
  const byId = new Map(pieces.filter(inCloset).map((p) => [p.id, p]));
  const list = all.sort((a, b) => (b.startDate || b.createdAt).localeCompare(a.startDate || a.createdAt));
  return (
    <main>
      <div className="h">
        <span>
          Packing <span className="g">{list.length}</span>
        </span>
      </div>
      <div className="tiles">
        {list.map((s) => {
          const ps = suitcasePieceIds(s, fits).map((id) => byId.get(id)).filter((p): p is Piece => !!p);
          const packed = ps.filter((p) => s.packedIds.includes(p.id)).length;
          return (
            <Link key={s.id} href={`/packing/${s.id}`}>
              <Cover all pieces={ps} empty="Empty suitcase" />
              <div className="row">
                <span>{s.name}</span>
                <span className="g">{ps.length ? `${packed}/${ps.length} packed` : ""}</span>
              </div>
              {(s.startDate || s.endDate) && <div className="g">{tripDates(s.startDate, s.endDate)}</div>}
            </Link>
          );
        })}
        <NewSuitcase />
      </div>
    </main>
  );
}
