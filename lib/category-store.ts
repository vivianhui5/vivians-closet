import { promises as fs } from "node:fs";
import path from "node:path";
import { DEFAULT_CATEGORIES, slug, type Category } from "./categories";
import { collection } from "./collection";
import { DATA_DIR } from "./paths";

// The closet's categories, in display order, kept as one settings document.
type Setting = { id: "categories"; list: Category[] };
const settings = collection<Setting>("settings");

export async function listCategories(): Promise<Category[]> {
  const doc = await settings.get("categories");
  if (doc) return doc.list;
  try {
    // Older local closets kept them in data/categories.json.
    const legacy = JSON.parse(await fs.readFile(path.join(DATA_DIR, "categories.json"), "utf8"));
    if (Array.isArray(legacy) && legacy.every((c) => typeof c === "string")) return legacy;
  } catch {}
  return [...DEFAULT_CATEGORIES];
}

let queue: Promise<unknown> = Promise.resolve();
export function updateCategories(fn: (list: Category[]) => Category[]) {
  const next = queue.then(async () => {
    const list = fn(await listCategories());
    await settings.put({ id: "categories", list });
    return list;
  });
  queue = next.catch(() => {});
  return next;
}

export async function isCategory(v: unknown): Promise<boolean> {
  return typeof v === "string" && (await listCategories()).includes(v);
}

// Two names clash if they'd share a URL (e.g. "T-shirts" and "T shirts").
export const clashes = (list: Category[], name: string) => list.some((c) => slug(c) === slug(name));
