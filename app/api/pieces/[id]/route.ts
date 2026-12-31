import { NextResponse } from "next/server";
import { isCategory } from "@/lib/category-store";
import { frontView } from "@/lib/gemini";
import { deleteFile, mimeOf, readFile, saveFile } from "@/lib/blobs";
import { shrinkView } from "@/lib/images";
import { deletePiece, getPiece, updatePiece } from "@/lib/store";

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
  try {
    const data = await readFile(piece.original);
    const text = typeof note === "string" ? note.trim().slice(0, 300) : "";
    const previous =
      text && piece.image ? { data: await readFile(piece.image), mimeType: mimeOf(piece.image) } : undefined;
    const made = await frontView(data, mimeOf(piece.original), piece.category, text ? { note: text, previous } : undefined);
    const view = await shrinkView(made.data);
    const image = await saveFile(`${id}-${Date.now().toString(36)}.${view.ext}`, view.data, view.mimeType);
    await deleteFile(piece.image);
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
