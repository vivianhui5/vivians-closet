"use client";

import type { Outfit } from "@/lib/plans";
import type { Piece } from "@/lib/store";
import OutfitBuilder from "./outfits/outfit-builder";
import Sheet from "./sheet";

// The outfit builder in a modal, so making an outfit never leaves the calendar or the suitcase.
export default function OutfitModal({
  title,
  onClose,
  ...props
}: {
  title: string;
  onClose: () => void;
  pieces: Piece[];
  categories: string[];
  outfit?: Outfit;
  event?: { id: string; date: string; label: string };
  suitcase?: { id: string; name: string; pieceIds: string[] };
  planDate?: string;
  start?: string[];
  replaceId?: string;
}) {
  return (
    <Sheet title={title} onClose={onClose} wide>
      <OutfitBuilder {...props} onDone={onClose} />
    </Sheet>
  );
}
