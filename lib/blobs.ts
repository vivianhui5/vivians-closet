import { promises as fs } from "node:fs";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { DATA_DIR } from "./paths";

// Photos: Vercel Blob when BLOB_READ_WRITE_TOKEN is set (as on Vercel), otherwise data/images.
export const IMAGES = path.join(DATA_DIR, "images");
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const isUrl = (ref: string) => /^https?:\/\//.test(ref);

// Saves a file and returns the reference to store: a URL, or a local file name.
export async function saveFile(name: string, data: Buffer, contentType: string): Promise<string> {
  if (blobEnabled()) {
    const blob = await put(`closet/${name}`, data, {
      access: "public",
      contentType,
      addRandomSuffix: true, // unguessable URLs
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return blob.url;
  }
  await fs.mkdir(IMAGES, { recursive: true });
  await fs.writeFile(path.join(IMAGES, name), data);
  return name;
}

export async function readFile(ref: string): Promise<Buffer> {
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
    if (isUrl(ref)) await del(ref);
    else await fs.rm(path.join(IMAGES, ref), { force: true });
  } catch (e) {
    console.error("closet: couldn't delete", ref, e);
  }
}

export const mimeOf = (ref: string) =>
  ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif" })[
    ref.split("?")[0].split(".").pop()!.toLowerCase()
  ] ?? "image/jpeg";
