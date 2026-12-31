import type { Category } from "./categories";
import { collection, newId } from "./collection";
import { deleteFile } from "./blobs";

export { newId };

export type Piece = {
  id: string;
  name: string;
  category: Category;
  color: string;
  createdAt: string;
  original: string; // the photo as uploaded (file name or URL)
  image: string | null; // the AI front view, null until it's made or if it failed
  error?: string;
  suggestedCategory?: string; // AI's idea for a new category when none fit
  // processing: with the AI · review: waiting for you · closet (or missing): in the closet
  status?: "processing" | "review" | "closet";
  startedAt?: string; // when the AI last started on it
};

export const inCloset = (p: Piece) => !p.status || p.status === "closet";

const pieces = collection<Piece>("pieces");

export const listPieces = async () => (await pieces.list()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
export const getPiece = pieces.get;
export const addPiece = pieces.put;
export const updatePiece = (id: string, patch: Partial<Omit<Piece, "id">>) => pieces.update(id, patch);

// Move every piece (in the closet or waiting for review) from one category name to another.
export const renameCategoryOnPieces = (from: string, to: string) =>
  pieces.updateAll((p) => (p.category === from ? { ...p, category: to } : p));

export async function deletePiece(id: string) {
  const piece = await pieces.get(id);
  if (!piece) return undefined;
  await pieces.remove(id);
  await Promise.all([deleteFile(piece.original), deleteFile(piece.image)]);
  return piece;
}
