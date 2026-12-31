import { NextResponse } from "next/server";
import { isDate, suitcases } from "@/lib/plans";

export const runtime = "nodejs";

// { name, startDate?, endDate? }
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim().slice(0, 60);
  if (!name) return NextResponse.json({ error: "Give it a name." }, { status: 400 });
  const date = (d: unknown) => (isDate(d) ? d : "");
  return NextResponse.json(
    await suitcases.add({
      name,
      startDate: date(body.startDate),
      endDate: date(body.endDate),
      outfitIds: [],
      pieceIds: [],
      packedIds: [],
      createdAt: new Date().toISOString(),
    }),
  );
}
