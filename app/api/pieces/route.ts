import { NextResponse } from "next/server";
import { MissingKeyError } from "@/lib/gemini";
import { saveFile } from "@/lib/blobs";
import { shrinkPhoto } from "@/lib/images";
import { processLater, resumeStale } from "@/lib/processor";
import { addPiece, listPieces, newId } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 300; // the AI work runs after the response, within this limit

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export async function GET() {
  await resumeStale();
  return NextResponse.json(await listPieces());
}

// POST one photo (multipart field "photo"). Saves it and starts the AI; returns at once.
export async function POST(req: Request) {
  if (!process.env.GEMINI_API_KEY?.trim())
    return NextResponse.json({ error: new MissingKeyError().message }, { status: 503 });
  const form = await req.formData();
  const file = form.get("photo");
  if (!(file instanceof File)) return NextResponse.json({ error: "No photo sent." }, { status: 400 });
  const type = file.type || "image/jpeg";
  if (!TYPES.includes(type)) return NextResponse.json({ error: `Unsupported file type: ${type}` }, { status: 400 });

  const id = newId();
  const photo = await shrinkPhoto(Buffer.from(await file.arrayBuffer()), type);
  const original = await saveFile(`${id}-original.${photo.ext}`, photo.data, photo.mimeType);
  const now = new Date().toISOString();
  const piece = await addPiece({
    id,
    name: "",
    category: "",
    color: "",
    createdAt: now,
    original,
    image: null,
    status: "processing",
    startedAt: now,
  });
  processLater(id);
  return NextResponse.json(piece);
}
