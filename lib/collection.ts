import { promises as fs } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "./paths";
import { randomUUID } from "node:crypto";

// A tiny JSON-file collection (data/<name>.json) with serialised, atomic writes.
export function collection<T extends { id: string }>(name: string) {
  const DATA = DATA_DIR;
  const FILE = path.join(DATA, `${name}.json`);
  let queue: Promise<unknown> = Promise.resolve();

  const list = async (): Promise<T[]> => {
    try {
      return JSON.parse(await fs.readFile(FILE, "utf8"));
    } catch {
      return [];
    }
  };

  const write = <R>(fn: (all: T[]) => { all: T[]; result: R }) => {
    const next = queue.then(async () => {
      const { all, result } = fn(await list());
      await fs.mkdir(DATA, { recursive: true });
      await fs.writeFile(FILE + ".tmp", JSON.stringify(all, null, 2));
      await fs.rename(FILE + ".tmp", FILE);
      return result;
    });
    queue = next.catch(() => {});
    return next;
  };

  return {
    list,
    get: async (id: string) => (await list()).find((x) => x.id === id),
    add: (item: Omit<T, "id">) => {
      const full = { ...item, id: randomUUID().replace(/-/g, "").slice(0, 12) } as T;
      return write((all) => ({ all: [...all, full], result: full }));
    },
    update: (id: string, patch: Partial<T>) =>
      write((all) => {
        let found: T | undefined;
        const next = all.map((x) => (x.id === id ? (found = { ...x, ...patch, id }) : x));
        return { all: next, result: found };
      }),
    updateAll: (fn: (x: T) => T) => write((all) => ({ all: all.map(fn), result: undefined })),
    remove: (id: string) =>
      write((all) => ({ all: all.filter((x) => x.id !== id), result: all.some((x) => x.id === id) })),
  };
}
