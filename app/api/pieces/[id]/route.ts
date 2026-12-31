import { NextResponse } from "next/server";
import { promises as fs } from "node:fs";
import path from "node:path";
import { isCategory } from "@/lib/category-store";
import { frontView } from "@/lib/gemini";
import { deletePiece, getPiece, IMAGES, saveImage, updatePiece } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 300;

type Ctx = { params: Promise<{ id: string }> };

// Edit name / category / colour.
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, string | undefined> = {};
  if (body.status === "closet" || body.status === "review") patch.status = body.status;
  if (body.status === "closet" && !(await getPiece(id))?.category)
    return NextResponse.json({ error: "Choose a category first." }, { status: 400 });
  if (typeof body.name === "string") patch.name = body.name.slice(0, 60);
  if (typeof body.color === "string") patch.color = body.color.slice(0, 30);
  if (body.category !== undefined) {
    if (!(await isCategory(body.category))) return NextResponse.json({ error: "Unknown category." }, { status: 400 });
    patch.category = body.category;
    patch.suggestedCategory = undefined;
  }
  const piece = await updatePiece(id, patch);
  return piece ? NextResponse.json(piece) : NextResponse.json({ error: "Not found." }, { status: 404 });
}

// Redo the front view from the original photo.
export async function POST(req: Request, { params }: Ctx) {
  const { note } = await req.json().catch(() => ({}));
  const { id } = await params;
  const piece = await getPiece(id);
  if (!piece) return NextResponse.json({ error: "Not found." }, { status: 404 });
  const data = await fs.readFile(path.join(IMAGES, piece.original));
  const mimeType = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif" }[
    piece.original.split(".").pop() ?? "jpg"
  ] ?? "image/jpeg";
  try {
    const text = typeof note === "string" ? note.trim().slice(0, 300) : "";
    const previous = text && piece.image
      ? { data: await fs.readFile(path.join(IMAGES, piece.image)), mimeType: "image/png" }
      : undefined;
    const view = await frontView(data, mimeType, piece.category, text ? { note: text, previous } : undefined);
    const image = `${id}-${Date.now().toString(36)}.png`;
    await saveImage(image, view.data);
    if (piece.image) await fs.rm(path.join(IMAGES, piece.image), { force: true });
    return NextResponse.json(await updatePiece(id, { image, error: undefined }));
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const removed = await deletePiece(id);
  return removed ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found." }, { status: 404 });
}
