import { promises as fs } from "node:fs";
import path from "node:path";
import { IMAGES, isBlob, openBlob } from "@/lib/blobs";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", webp: "image/webp", heic: "image/heic", heif: "image/heif",
};
// Files never change (each save gets a new name), so the browser can keep them. "private": not shared caches.
const CACHE = "private, max-age=31536000, immutable";

// Serves photos: /files/<name> from data/images, /files/blob/closet/<name> from the private Blob store.
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const ref = (await params).path.join("/");
  if (isBlob(ref)) {
    if (!/^blob\/closet\/[\w.-]+$/.test(ref)) return new Response("Not found", { status: 404 });
    const b = await openBlob(ref).catch(() => null);
    if (!b) return new Response("Not found", { status: 404 });
    return new Response(b.stream, { headers: { "Content-Type": b.contentType, "Cache-Control": CACHE } });
  }
  if (!/^[a-z0-9-]+\.(png|jpg|webp|heic|heif)$/i.test(ref)) return new Response("Not found", { status: 404 });
  try {
    const data = await fs.readFile(path.join(IMAGES, ref));
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": TYPES[ref.split(".").pop()!.toLowerCase()], "Cache-Control": CACHE },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
