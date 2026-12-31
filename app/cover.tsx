import type { Piece } from "@/lib/store";
import PieceImage from "./piece-image";

// Pieces in a grid inside a 3:4 frame. Closet covers show up to four;
// outfits pass all to show every piece, re-gridding as the count grows.
export default function Cover({
  pieces,
  empty = "+ Add photos",
  all = false,
}: {
  pieces: Piece[];
  empty?: string;
  all?: boolean;
}) {
  const shown = all ? pieces : pieces.slice(0, 4);
  const n = shown.length;
  if (n === 0)
    return (
      <div className="cover one">
        <div className="empty">{empty}</div>
      </div>
    );
  if (n <= 4) {
    const cls = n === 1 ? "cover one" : n === 2 ? "cover two" : "cover";
    return (
      <div className={cls}>
        {shown.map((p) => (
          <PieceImage key={p.id} piece={p} />
        ))}
        {n === 3 && <div className="blank" />}
      </div>
    );
  }
  // 5–6 → 2×3, 7–9 → 3×3, 10–12 → 3×4, then 4 columns.
  const cols = n <= 6 ? 2 : n <= 12 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  return (
    <div
      className="cover"
      style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}
    >
      {shown.map((p) => (
        <PieceImage key={p.id} piece={p} />
      ))}
      {Array.from({ length: rows * cols - n }, (_, i) => (
        <div key={i} className="blank" />
      ))}
    </div>
  );
}
