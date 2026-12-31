import { NextResponse } from "next/server";
import { events, isDate, outfits, type CalEvent } from "@/lib/plans";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const patch: Partial<CalEvent> = {};
  if (typeof body.title === "string") patch.title = body.title.trim().slice(0, 60);
  if (body.date !== undefined) {
    if (body.date !== "" && !isDate(body.date)) return NextResponse.json({ error: "Bad date." }, { status: 400 });
    patch.date = body.date;
    // Moving to another day puts it last there.
    const same = (await events.list()).filter((e) => e.date === body.date && e.id !== id);
    patch.order = same.reduce((m, e) => Math.max(m, e.order ?? 0), -1) + 1;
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
