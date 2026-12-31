import { NextResponse } from "next/server";
import { events, isDate, isTime } from "@/lib/plans";

export const runtime = "nodejs";

// { date: "YYYY-MM-DD", time: "HH:MM" | "", title }
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const title = String(body.title ?? "").trim().slice(0, 60);
  if (!isDate(body.date)) return NextResponse.json({ error: "Bad date." }, { status: 400 });
  if (!isTime(body.time ?? "")) return NextResponse.json({ error: "Bad time." }, { status: 400 });
  if (!title) return NextResponse.json({ error: "Give it a name." }, { status: 400 });
  return NextResponse.json(await events.add({ date: body.date, time: body.time ?? "", title, outfitId: null }));
}
