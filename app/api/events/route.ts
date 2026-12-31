import { NextResponse } from "next/server";
import { events, isDate, outfits } from "@/lib/plans";

export const runtime = "nodejs";

const dayOrBank = (d: unknown) => (d === "" || isDate(d) ? (d as string) : null);

// Add an outfit to a day (or to the bank with date ""): { date, outfitId?, title? }. Goes last in that day.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const date = dayOrBank(body.date ?? "");
  if (date === null) return NextResponse.json({ error: "Bad date." }, { status: 400 });
  const outfitId = typeof body.outfitId === "string" ? body.outfitId : null;
  if (outfitId && !(await outfits.get(outfitId))) return NextResponse.json({ error: "Unknown outfit." }, { status: 400 });
  const same = (await events.list()).filter((e) => e.date === date);
  const order = same.reduce((m, e) => Math.max(m, e.order ?? 0), -1) + 1;
  return NextResponse.json(
    await events.add({ date, title: String(body.title ?? "").trim().slice(0, 60), outfitId, order }),
  );
}

// Apply a drag and drop: { moves: [{ id, date, order }] }.
export async function PUT(req: Request) {
  const body = await req.json().catch(() => ({}));
  const moves = Array.isArray(body.moves) ? body.moves : [];
  for (const m of moves) {
    const date = dayOrBank(m?.date);
    if (typeof m?.id !== "string" || date === null || typeof m.order !== "number")
      return NextResponse.json({ error: "Bad move." }, { status: 400 });
  }
  const byId = new Map(moves.map((m: { id: string; date: string; order: number }) => [m.id, m]));
  await events.updateAll((e) => {
    const m = byId.get(e.id) as { date: string; order: number } | undefined;
    return m ? { ...e, date: m.date, order: m.order } : e;
  });
  return NextResponse.json({ ok: true });
}
