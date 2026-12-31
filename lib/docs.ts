import { promises as fs } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { DATA_DIR } from "./paths";

// Where closet data lives: a Postgres database (Neon) when DATABASE_URL is set, as on Vercel;
// otherwise JSON files in data/ for running on your own computer.
export type Doc = { id: string };

interface Backend {
  list<T extends Doc>(kind: string): Promise<T[]>;
  put<T extends Doc>(kind: string, doc: T): Promise<void>;
  putMany<T extends Doc>(kind: string, docs: T[]): Promise<void>;
  remove(kind: string, id: string): Promise<void>;
}

const dbUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL;

/* ---------- Postgres: one row per document ---------- */

function postgres(url: string): Backend {
  const sql = neon(url);
  let ready: Promise<unknown> | undefined;
  const table = () =>
    (ready ??= sql`create table if not exists docs (
      kind text not null, id text not null, data jsonb not null, primary key (kind, id))`);
  const upsert = (kind: string, doc: Doc) =>
    sql`insert into docs (kind, id, data) values (${kind}, ${doc.id}, ${JSON.stringify(doc)}::jsonb)
        on conflict (kind, id) do update set data = excluded.data`;
  return {
    async list<T extends Doc>(kind: string) {
      await table();
      const rows = await sql`select data from docs where kind = ${kind}`;
      return rows.map((r) => r.data as T);
    },
    async put(kind, doc) {
      await table();
      await upsert(kind, doc);
    },
    async putMany(kind, docs) {
      await table();
      if (docs.length) await sql.transaction(docs.map((d) => upsert(kind, d)));
    },
    async remove(kind, id) {
      await table();
      await sql`delete from docs where kind = ${kind} and id = ${id}`;
    },
  };
}

/* ---------- Files: data/<kind>.json, an array of documents ---------- */

function files(): Backend {
  const file = (kind: string) => path.join(DATA_DIR, `${kind}.json`);
  let queue: Promise<unknown> = Promise.resolve();
  const read = async <T,>(kind: string): Promise<T[]> => {
    try {
      return JSON.parse(await fs.readFile(file(kind), "utf8"));
    } catch {
      return [];
    }
  };
  // Writes are serialised so parallel requests don't overwrite each other.
  const write = <T extends Doc>(kind: string, fn: (all: T[]) => T[]) => {
    const next = queue.then(async () => {
      const all = fn(await read<T>(kind));
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(file(kind) + ".tmp", JSON.stringify(all, null, 2));
      await fs.rename(file(kind) + ".tmp", file(kind));
    });
    queue = next.catch(() => {});
    return next;
  };
  const merge = <T extends Doc>(all: T[], docs: T[]) => {
    const byId = new Map(docs.map((d) => [d.id, d]));
    const out = all.map((x) => byId.get(x.id) ?? x);
    for (const d of docs) if (!all.some((x) => x.id === d.id)) out.push(d);
    return out;
  };
  return {
    list: read,
    put: (kind, doc) => write(kind, (all) => merge(all, [doc])),
    putMany: (kind, docs) => write(kind, (all) => merge(all, docs)),
    remove: (kind, id) => write(kind, (all) => all.filter((x) => x.id !== id)),
  };
}

const g = globalThis as unknown as { __closetDocs?: Backend };
export const docs = (): Backend => {
  // Vercel can't keep files, so there the data has to go to a database.
  if (!dbUrl() && process.env.VERCEL)
    throw new Error("No database connected: add Neon under Storage in Vercel, then redeploy.");
  return (g.__closetDocs ??= dbUrl() ? postgres(dbUrl()!) : files());
};
export const usingDatabase = () => Boolean(dbUrl());
