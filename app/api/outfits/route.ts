import { NextResponse } from "next/server";
import { events, isDate, outfits, suitcases } from "@/lib/plans";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await outfits.list());
}

// { pieceIds, eventId?, suitcaseId?, planDate?, replaceId? } — puts the outfit straight onto that event / day / suitcase.
// Outfits are matched by their pieces: saving the same set again reuses that outfit, so it counts as another wear.
// replaceId: the outfit this one replaces on that event or in that suitcase (editing from there changes only that spot).
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const pieceIds: string[] = Array.isArray(body.pieceIds) ? body.pieceIds.filter((x: unknown) => typeof x === "string") : [];
  if (!pieceIds.length) return NextResponse.json({ error: "Pick at least one piece." }, { status: 400 });
  const key = [...new Set(pieceIds)].sort().join(",");
  const match = (await outfits.list()).find((o) => [...new Set(o.pieceIds)].sort().join(",") === key);
  const outfit = match ?? (await outfits.add({ pieceIds, createdAt: new Date().toISOString() }));
  const replaceId = typeof body.replaceId === "string" && body.replaceId !== outfit.id ? body.replaceId : undefined;

  const ev = typeof body.eventId === "string" ? await events.get(body.eventId) : undefined;
  if (ev) await events.update(ev.id, { outfitId: outfit.id });
  // planDate: put it on that day of the calendar ("" = the unplanned bank).
  if (body.planDate === "" || isDate(body.planDate)) {
    const same = (await events.list()).filter((e) => e.date === body.planDate);
    const order = same.reduce((m, e) => Math.max(m, e.order ?? 0), -1) + 1;
    await events.add({ date: body.planDate, title: "", outfitId: outfit.id, order });
  }
  if (typeof body.suitcaseId === "string") {
    const sc = await suitcases.get(body.suitcaseId);
    if (sc) {
      const ids = sc.outfitIds.map((id) => (id === replaceId ? outfit.id : id));
      if (!ids.includes(outfit.id)) ids.push(outfit.id);
      const labels = replaceId && sc.labels?.[replaceId] ? { ...sc.labels, [outfit.id]: sc.labels[replaceId] } : sc.labels;
      await suitcases.update(sc.id, { outfitIds: [...new Set(ids)], labels });
    }
  }
  // The outfit it replaced, if nothing else uses it any more, goes away rather than cluttering the library.
  if (replaceId) {
    const usedOnDay = (await events.list()).some((e) => e.outfitId === replaceId);
    const usedInCase = (await suitcases.list()).some((x) => x.outfitIds.includes(replaceId));
    if (!usedOnDay && !usedInCase) await outfits.remove(replaceId);
  }
  return NextResponse.json({ ...outfit, reused: !!match });
}
