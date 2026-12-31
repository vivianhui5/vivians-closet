import { NextResponse } from "next/server";
import { events, isDate, outfits, suitcases } from "@/lib/plans";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await outfits.list());
}

// { pieceIds, eventId?, suitcaseId?, planDate? } — puts the new outfit straight onto that event / into that suitcase.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const pieceIds = Array.isArray(body.pieceIds) ? body.pieceIds.filter((x: unknown) => typeof x === "string") : [];
  if (!pieceIds.length) return NextResponse.json({ error: "Pick at least one piece." }, { status: 400 });
  const ev = typeof body.eventId === "string" ? await events.get(body.eventId) : undefined;
  const outfit = await outfits.add({
    pieceIds,
    createdAt: new Date().toISOString(),
  });
  if (ev) await events.update(ev.id, { outfitId: outfit.id });
  // planDate: put it on that day of the calendar ("" = the unplanned bank).
  if (body.planDate === "" || isDate(body.planDate)) {
    const same = (await events.list()).filter((e) => e.date === body.planDate);
    const order = same.reduce((m, e) => Math.max(m, e.order ?? 0), -1) + 1;
    await events.add({ date: body.planDate, title: "", outfitId: outfit.id, order });
  }
  if (typeof body.suitcaseId === "string") {
    const sc = await suitcases.get(body.suitcaseId);
    if (sc) await suitcases.update(sc.id, { outfitIds: [...sc.outfitIds, outfit.id] });
  }
  return NextResponse.json(outfit);
}
