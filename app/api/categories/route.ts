import { NextResponse } from "next/server";
import { cleanName } from "@/lib/categories";
import { clashes, listCategories, updateCategories } from "@/lib/category-store";
import { listPieces, renameCategoryOnPieces } from "@/lib/store";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await listCategories());
}

// Add a category at the end: { name }
export async function POST(req: Request) {
  const { name: raw } = await req.json().catch(() => ({}));
  const name = cleanName(String(raw ?? ""));
  if (!name) return NextResponse.json({ error: "Give it a name." }, { status: 400 });
  if (clashes(await listCategories(), name))
    return NextResponse.json({ error: `${name} is already in your closet.` }, { status: 409 });
  return NextResponse.json(await updateCategories((list) => [...list, name]));
}

// Reorder: { order: [...] } with exactly the same names.
export async function PUT(req: Request) {
  const { order } = await req.json().catch(() => ({}));
  const current = await listCategories();
  const same =
    Array.isArray(order) &&
    order.length === current.length &&
    new Set(order).size === order.length &&
    order.every((c: unknown) => typeof c === "string" && current.includes(c));
  if (!same) return NextResponse.json({ error: "That order doesn't match your categories." }, { status: 400 });
  return NextResponse.json(await updateCategories(() => order));
}

// Remove an empty category: { name }
export async function DELETE(req: Request) {
  const { name } = await req.json().catch(() => ({}));
  if ((await listPieces()).some((p) => p.category === name))
    return NextResponse.json({ error: "Move or remove its pieces first." }, { status: 409 });
  return NextResponse.json(await updateCategories((list) => list.filter((c) => c !== name)));
}

// Rename: { from, to }. Its pieces move with it.
export async function PATCH(req: Request) {
  const { from, to: raw } = await req.json().catch(() => ({}));
  const to = cleanName(String(raw ?? ""));
  const list = await listCategories();
  if (typeof from !== "string" || !list.includes(from)) return NextResponse.json({ error: "That category isn't there." }, { status: 404 });
  if (!to) return NextResponse.json({ error: "Give it a name." }, { status: 400 });
  if (to === from) return NextResponse.json(list);
  // Changing only the capitals is fine; matching another category isn't.
  if (clashes(list.filter((c) => c !== from), to))
    return NextResponse.json({ error: `${to} is already in your closet.` }, { status: 409 });
  const next = await updateCategories((l) => l.map((c) => (c === from ? to : c)));
  await renameCategoryOnPieces(from, to);
  return NextResponse.json(next);
}
