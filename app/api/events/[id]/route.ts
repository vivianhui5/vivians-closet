import { NextResponse } from "next/server";
import { events, isDate, isTime, outfits, type CalEvent } from "@/lib/plans";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const patch: Partial<CalEvent> = {};
  if (typeof body.title === "string" && body.title.trim()) patch.title = body.title.trim().slice(0, 60);
  if (body.time !== undefined) {
    if (!isTime(body.time)) return NextResponse.json({ error: "Bad time." }, { status: 400 });
    patch.time = body.time;
  }
  if (body.date !== undefined) {
    if (!isDate(body.date)) return NextResponse.json({ error: "Bad date." }, { status: 400 });
    patch.date = body.date;
  }
  if (body.outfitId !== undefined) {
    if (body.outfitId !== null && !(await outfits.get(body.outfitId)))
      return NextResponse.json({ error: "Unknown outfit." }, { status: 400 });
    patch.outfitId = body.outfitId;
  }
  const ev = await events.update(id, patch);
  return ev ? NextResponse.json(ev) : NextResponse.json({ error: "Not found." }, { status: 404 });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await events.remove(id);
  return NextResponse.json({ ok: true });
}
