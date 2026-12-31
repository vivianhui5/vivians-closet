import { NextResponse } from "next/server";
import { events, outfits } from "@/lib/plans";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await outfits.list());
}

// { name, pieceIds, eventId? } — eventId puts the new outfit straight onto that calendar event.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const pieceIds = Array.isArray(body.pieceIds) ? body.pieceIds.filter((x: unknown) => typeof x === "string") : [];
  if (!pieceIds.length) return NextResponse.json({ error: "Pick at least one piece." }, { status: 400 });
  const outfit = await outfits.add({
    name: String(body.name ?? "").trim().slice(0, 60) || "Untitled outfit",
    pieceIds,
    createdAt: new Date().toISOString(),
  });
  if (typeof body.eventId === "string") await events.update(body.eventId, { outfitId: outfit.id });
  return NextResponse.json(outfit);
}
