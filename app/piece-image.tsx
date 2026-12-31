import { fileUrl } from "@/lib/file-url";
import type { Piece } from "@/lib/store";

// The front view if there is one, otherwise the original photo.
export default function PieceImage({ piece }: { piece: Piece }) {
  const src = fileUrl(piece.image ?? piece.original);
  return (
    <div className={`ph${piece.image ? "" : " raw"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={piece.name} loading="lazy" />
    </div>
  );
}
