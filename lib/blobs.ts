import { promises as fs } from "node:fs";
import path from "node:path";
import { del, get, put } from "@vercel/blob";
import { DATA_DIR } from "./paths";

// Photos: a private Vercel Blob store when one is connected (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN),
// otherwise files in data/images. Either way they're served by /files, behind the login.
export const IMAGES = path.join(DATA_DIR, "images");
const blobEnabled = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const BLOB = "blob/"; // refs to private blobs look like "blob/closet/<name>"
const isUrl = (ref: string) => /^https?:\/\//.test(ref); // older public blobs
export const isBlob = (ref: string) => ref.startsWith(BLOB);

// Saves a file and returns the reference to store.
export async function saveFile(name: string, data: Buffer, contentType: string): Promise<string> {
  if (blobEnabled()) {
    const blob = await put(`closet/${name}`, data, {
      access: "private",
      contentType,
      addRandomSuffix: true,
    });
    return BLOB + blob.pathname;
  }
  await fs.mkdir(IMAGES, { recursive: true });
  await fs.writeFile(path.join(IMAGES, name), data);
  return name;
}

// A private blob as a stream, with its type (null if it's gone).
export async function openBlob(ref: string) {
  const res = await get(ref.slice(BLOB.length), { access: "private" });
  if (!res || res.statusCode !== 200) return null;
  return { stream: res.stream, contentType: res.blob.contentType };
}

export async function readFile(ref: string): Promise<Buffer> {
  if (isBlob(ref)) {
    const b = await openBlob(ref);
    if (!b) throw new Error(`Couldn't load ${ref}`);
    return Buffer.from(await new Response(b.stream).arrayBuffer());
  }
  if (isUrl(ref)) {
    const res = await fetch(ref);
    if (!res.ok) throw new Error(`Couldn't load ${ref} (${res.status})`);
    return Buffer.from(await res.arrayBuffer());
  }
  return fs.readFile(path.join(IMAGES, ref));
}

export async function deleteFile(ref: string | null | undefined) {
  if (!ref) return;
  try {
    if (isBlob(ref)) await del(ref.slice(BLOB.length));
    else if (isUrl(ref)) await del(ref);
    else await fs.rm(path.join(IMAGES, ref), { force: true });
  } catch (e) {
    console.error("closet: couldn't delete", ref, e);
  }
}

export const mimeOf = (ref: string) =>
  ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif" })[
    ref.split("?")[0].split(".").pop()!.toLowerCase()
  ] ?? "image/jpeg";
