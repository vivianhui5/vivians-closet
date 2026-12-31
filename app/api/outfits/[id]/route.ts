import { NextResponse } from "next/server";
import { events, outfits, suitcases, type Outfit } from "@/lib/plans";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const patch: Partial<Outfit> = {};
  if (typeof body.name === "string") patch.name = body.name.trim().slice(0, 60) || "Untitled outfit";
  if (Array.isArray(body.pieceIds)) {
    patch.pieceIds = body.pieceIds.filter((x: unknown) => typeof x === "string");
    if (!patch.pieceIds!.length) return NextResponse.json({ error: "Pick at least one piece." }, { status: 400 });
  }
  const outfit = await outfits.update(id, patch);
  return outfit ? NextResponse.json(outfit) : NextResponse.json({ error: "Not found." }, { status: 404 });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await outfits.remove(id);
  await events.updateAll((e) => (e.outfitId === id ? { ...e, outfitId: null } : e));
  await suitcases.updateAll((s) => ({ ...s, outfitIds: s.outfitIds.filter((x) => x !== id) }));
  return NextResponse.json({ ok: true });
}
