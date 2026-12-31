import { promises as fs } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./paths";
import { randomUUID } from "node:crypto";
import type { Category } from "./categories";

// Simple file-based store: data/pieces.json + data/images/*.
// Good enough for one person's closet; swap for a database when the app is hosted.

export type Piece = {
  id: string;
  name: string;
  category: Category;
  color: string;
  createdAt: string;
  original: string; // filename of the photo as uploaded
  image: string | null; // filename of the AI front view, null if it failed
  error?: string;
  suggestedCategory?: string; // AI's idea for a new category when none fit
  // processing: queued for the AI · review: waiting for you · closet (or missing): in the closet
  status?: "processing" | "review" | "closet";
};

export const inCloset = (p: Piece) => !p.status || p.status === "closet";

export const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
};

const DATA = DATA_DIR;
export const IMAGES = path.join(DATA, "images");
const DB = path.join(DATA, "pieces.json");

async function read(): Promise<Piece[]> {
  try {
    return JSON.parse(await fs.readFile(DB, "utf8"));
  } catch {
    return [];
  }
}

// Serialise writes so parallel uploads don't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function write(fn: (pieces: Piece[]) => Piece[] | Promise<Piece[]>) {
  const next = queue.then(async () => {
    const updated = await fn(await read());
    await fs.mkdir(DATA, { recursive: true });
    const tmp = DB + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(updated, null, 2));
    await fs.rename(tmp, DB);
    return updated;
  });
  queue = next.catch(() => {});
  return next;
}

export async function listPieces(): Promise<Piece[]> {
  const all = await read();
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getPiece(id: string) {
  return (await read()).find((p) => p.id === id);
}

export function newId() {
  return randomUUID().replace(/-/g, "").slice(0, 12);
}

export async function saveImage(name: string, data: Buffer) {
  await fs.mkdir(IMAGES, { recursive: true });
  await fs.writeFile(path.join(IMAGES, name), data);
}

export async function addPiece(piece: Piece) {
  await write((all) => [...all, piece]);
  return piece;
}

export async function updatePiece(id: string, patch: Partial<Omit<Piece, "id">>) {
  let found: Piece | undefined;
  await write((all) =>
    all.map((p) => (p.id === id ? (found = { ...p, ...patch }) : p)),
  );
  return found;
}

export async function deletePiece(id: string) {
  let removed: Piece | undefined;
  await write((all) => {
    removed = all.find((p) => p.id === id);
    return all.filter((p) => p.id !== id);
  });
  if (removed) {
    for (const f of [removed.original, removed.image]) {
      if (f) await fs.rm(path.join(IMAGES, f), { force: true });
    }
  }
  return removed;
}
