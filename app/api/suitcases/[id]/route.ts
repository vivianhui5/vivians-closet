import { NextResponse } from "next/server";
import { isDate, suitcases, type Suitcase } from "@/lib/plans";

export const runtime = "nodejs";
type Ctx = { params: Promise<{ id: string }> };

const ids = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string"))] : undefined);

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const patch: Partial<Suitcase> = {};
  if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 60);
  for (const k of ["startDate", "endDate"] as const)
    if (body[k] !== undefined) patch[k] = isDate(body[k]) ? body[k] : "";
  for (const k of ["outfitIds", "pieceIds"] as const) {
    const v = ids(body[k]);
    if (v) patch[k] = v;
  }
  if (body.labels && typeof body.labels === "object") {
    const labels: Record<string, string> = {};
    for (const [k, v] of Object.entries(body.labels)) if (typeof v === "string" && v.trim()) labels[k] = v.trim().slice(0, 60);
    patch.labels = labels;
  }
  const s = await suitcases.update(id, patch);
  return s ? NextResponse.json(s) : NextResponse.json({ error: "Not found." }, { status: 404 });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await suitcases.remove(id);
  return NextResponse.json({ ok: true });
}
