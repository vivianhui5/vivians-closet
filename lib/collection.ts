import { randomUUID } from "node:crypto";
import { docs, type Doc } from "./docs";

export const newId = () => randomUUID().replace(/-/g, "").slice(0, 12);

// A named set of documents (pieces, outfits, events…), stored by lib/docs.
export function collection<T extends Doc>(kind: string) {
  const list = () => docs().list<T>(kind);
  const get = async (id: string) => (await list()).find((x) => x.id === id);
  return {
    list,
    get,
    put: async (doc: T) => {
      await docs().put(kind, doc);
      return doc;
    },
    add: async (item: Omit<T, "id">) => {
      const doc = { ...item, id: newId() } as T;
      await docs().put(kind, doc);
      return doc;
    },
    update: async (id: string, patch: Partial<T>) => {
      const current = await get(id);
      if (!current) return undefined;
      const next = { ...current, ...patch, id } as T;
      // A field patched to undefined is removed.
      for (const k of Object.keys(patch)) if (patch[k as keyof T] === undefined) delete next[k as keyof T];
      await docs().put(kind, next);
      return next;
    },
    updateAll: async (fn: (x: T) => T) => {
      const all = await list();
      const changed = all.map(fn).filter((x, i) => JSON.stringify(x) !== JSON.stringify(all[i]));
      await docs().putMany(kind, changed);
    },
    remove: async (id: string) => {
      const existed = Boolean(await get(id));
      await docs().remove(kind, id);
      return existed;
    },
  };
}
