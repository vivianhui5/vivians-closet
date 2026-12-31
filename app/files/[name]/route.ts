import { promises as fs } from "node:fs";
import path from "node:path";
import { IMAGES } from "@/lib/blobs";

export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", webp: "image/webp", heic: "image/heic", heif: "image/heif",
};

// Serves saved photos from data/images.
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[a-z0-9-]+\.(png|jpg|webp|heic|heif)$/i.test(name)) return new Response("Not found", { status: 404 });
  try {
    const data = await fs.readFile(path.join(IMAGES, name));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": TYPES[name.split(".").pop()!.toLowerCase()],
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
