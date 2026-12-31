import { promises as fs } from "node:fs";
import path from "node:path";
import { listCategories } from "./category-store";
import { frontView, tagPiece } from "./gemini";
import { getPiece, IMAGES, listPieces, MIME_BY_EXT, saveImage, updatePiece, type Piece } from "./store";

// Background queue: uploaded photos are processed one at a time, then wait in "To review".
// Kept on globalThis so it survives dev hot reloads.
type Queue = { ids: string[]; running: boolean; resumed: boolean };
const g = globalThis as unknown as { __closetQueue?: Queue };
const q = (g.__closetQueue ??= { ids: [], running: false, resumed: false });

export function enqueue(id: string) {
  if (!q.ids.includes(id)) q.ids.push(id);
  void run();
}

// After a restart, pick up anything that was still waiting.
export async function resume() {
  if (q.resumed) return;
  q.resumed = true;
  const waiting = (await listPieces()).filter((p) => p.status === "processing").reverse();
  waiting.forEach((p) => enqueue(p.id));
}

async function run() {
  if (q.running) return;
  q.running = true;
  try {
    while (q.ids.length) {
      const id = q.ids.shift()!;
      await processOne(id).catch((e) => console.error("closet: processing failed", id, e));
    }
  } finally {
    q.running = false;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// One retry for rate limits and temporary server errors.
async function withRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const status = (e as { status?: number }).status;
    if (status && [429, 500, 503].includes(status)) {
      await sleep(8000);
      return fn();
    }
    throw e;
  }
}

async function processOne(id: string) {
  const piece = await getPiece(id);
  if (!piece || piece.status !== "processing") return;
  const data = await fs.readFile(path.join(IMAGES, piece.original));
  const mimeType = MIME_BY_EXT[piece.original.split(".").pop() ?? ""] ?? "image/jpeg";

  console.log(`closet: polishing ${id}`);
  const patch: Partial<Piece> = { status: "review" };
  try {
    Object.assign(patch, await withRetry(async () => tagPiece(data, mimeType, await listCategories())));
    const view = await withRetry(() => frontView(data, mimeType, patch.category!));
    patch.image = `${id}-${Date.now().toString(36)}.png`;
    await saveImage(patch.image, view.data);
  } catch (e) {
    patch.error = (e as Error).message;
    if (!patch.name) patch.name = "Untitled piece";
  }
  console.log(`closet: ${id} ${patch.error ? "failed: " + patch.error : "ready"}`);
  const saved = await updatePiece(id, patch);
  // Removed while it was being processed: clean up the new image.
  if (!saved && patch.image) await fs.rm(path.join(IMAGES, patch.image), { force: true });
}
