// Client-safe helpers. The saved list (and its order) lives in lib/category-store.ts.

export type Category = string;

export const DEFAULT_CATEGORIES: Category[] = [
  "Blouses",
  "Basics",
  "Sweaters",
  "Pants",
  "Skirts",
  "Shoes",
  "Workout",
  "Jackets",
];

export const slug = (c: Category) =>
  c.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "category";

export const fromSlug = (list: Category[], s: string) => list.find((c) => slug(c) === s.toLowerCase());

// Tidy a typed name: trim, collapse spaces, capitalise the first letter.
export const cleanName = (raw: string) => {
  const s = raw.replace(/\s+/g, " ").trim().slice(0, 30);
  return s ? s[0].toUpperCase() + s.slice(1) : "";
};
