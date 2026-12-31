import { after } from "next/server";
import { listCategories } from "./category-store";
import { frontView, tagPiece } from "./gemini";
import { deleteFile, mimeOf, readFile, saveFile } from "./blobs";
import { shrinkView } from "./images";
import { getPiece, listPieces, updatePiece, type Piece } from "./store";

// Photos are polished right after the upload request answers (Next's after(), which keeps
// the work alive on Vercel too). A piece that's been "processing" too long is picked up again.
const STALE_MS = 6 * 60 * 1000;

export function processLater(id: string) {
  after(() => processOne(id).catch((e) => console.error("closet: processing failed", id, e)));
}

// Restart anything stuck, e.g. after a restart or a timed-out function.
export async function resumeStale() {
  const now = Date.now();
  for (const p of await listPieces())
    if (p.status === "processing" && (!p.startedAt || now - Date.parse(p.startedAt) > STALE_MS)) {
      await updatePiece(p.id, { startedAt: new Date().toISOString() });
      processLater(p.id);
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
  console.log(`closet: polishing ${id}`);
  const data = await readFile(piece.original);
  const mimeType = mimeOf(piece.original);

  const patch: Partial<Piece> = { status: "review", startedAt: undefined };
  try {
    Object.assign(patch, await withRetry(async () => tagPiece(data, mimeType, await listCategories())));
    const view = await shrinkView((await withRetry(() => frontView(data, mimeType, patch.category!))).data);
    patch.image = await saveFile(`${id}-${Date.now().toString(36)}.${view.ext}`, view.data, view.mimeType);
  } catch (e) {
    patch.error = (e as Error).message;
    if (!patch.name) patch.name = "Untitled piece";
  }
  console.log(`closet: ${id} ${patch.error ? "failed: " + patch.error : "ready"}`);
  const saved = await updatePiece(id, patch);
  if (!saved) await deleteFile(patch.image); // removed while it was being processed
}
