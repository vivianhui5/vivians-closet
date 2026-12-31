import { promises as fs } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./paths";
import { DEFAULT_CATEGORIES, slug, type Category } from "./categories";

// data/categories.json holds the closet's categories in display order.
const DATA = DATA_DIR;
const FILE = path.join(DATA, "categories.json");

export async function listCategories(): Promise<Category[]> {
  try {
    const list = JSON.parse(await fs.readFile(FILE, "utf8"));
    if (Array.isArray(list) && list.every((c) => typeof c === "string")) return list;
  } catch {}
  return [...DEFAULT_CATEGORIES];
}

let queue: Promise<unknown> = Promise.resolve();
export function updateCategories(fn: (list: Category[]) => Category[]) {
  const next = queue.then(async () => {
    const list = fn(await listCategories());
    await fs.mkdir(DATA, { recursive: true });
    await fs.writeFile(FILE + ".tmp", JSON.stringify(list, null, 2));
    await fs.rename(FILE + ".tmp", FILE);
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
