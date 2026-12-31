import sharp from "sharp";

// Keep what's stored small: ~250 KB for the photo, ~150 KB for the clean view.

// The uploaded photo: upright, at most 1600px, JPEG. Falls back to the file as sent.
export async function shrinkPhoto(data: Buffer, mimeType: string) {
  try {
    const out = await sharp(data)
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();
    return { data: out, mimeType: "image/jpeg", ext: "jpg" };
  } catch {
    const ext = mimeType.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
    return { data, mimeType, ext };
  }
}

// The AI front view: 1200px tall WebP, keeping the transparent background.
export async function shrinkView(data: Buffer) {
  const out = await sharp(data)
    .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86, alphaQuality: 90 })
    .toBuffer();
  return { data: out, mimeType: "image/webp", ext: "webp" };
}
