import { NextResponse } from "next/server";
import { MissingKeyError } from "@/lib/gemini";
import { enqueue, resume } from "@/lib/processor";
import { addPiece, listPieces, newId, saveImage, type Piece } from "@/lib/store";

export const runtime = "nodejs";

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

export async function GET() {
  void resume();
  return NextResponse.json(await listPieces());
}

// POST one photo (multipart field "photo"). Saves it and queues it for the AI; returns at once.
export async function POST(req: Request) {
  if (!process.env.GEMINI_API_KEY?.trim())
    return NextResponse.json({ error: new MissingKeyError().message }, { status: 503 });
  const form = await req.formData();
  const file = form.get("photo");
  if (!(file instanceof File)) return NextResponse.json({ error: "No photo sent." }, { status: 400 });
  const mimeType = file.type || "image/jpeg";
  if (!EXT[mimeType]) return NextResponse.json({ error: `Unsupported file type: ${mimeType}` }, { status: 400 });
  if (file.size > 20 * 1024 * 1024) return NextResponse.json({ error: "Photo is over 20 MB." }, { status: 400 });

  const id = newId();
  const original = `${id}-original.${EXT[mimeType]}`;
  await saveImage(original, Buffer.from(await file.arrayBuffer()));
  const piece: Piece = {
    id,
    name: "",
    category: "",
    color: "",
    createdAt: new Date().toISOString(),
    original,
    image: null,
    status: "processing",
  };
  await addPiece(piece);
  void resume();
  enqueue(id);
  return NextResponse.json(piece);
}
