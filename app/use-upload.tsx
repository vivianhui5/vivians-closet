"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

// Phone photos can be 5+ MB; shrink to at most 2000px JPEG before sending (Vercel takes up to 4.5 MB).
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 3_000_000 && file.type === "image/jpeg") return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86));
    return blob ?? file;
  } catch {
    return file; // e.g. a format this browser can't read; send it as is
  }
}

// Sends photos to the server one at a time. The server queues them for the AI,
// so this only takes as long as the upload itself.
export function useUpload() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const queue = useRef<File[]>([]);
  const busy = useRef(false);
  const [progress, setProgress] = useState({ total: 0, done: 0 });
  const [error, setError] = useState("");

  const pump = async () => {
    if (busy.current) return;
    busy.current = true;
    while (queue.current.length) {
      const form = new FormData();
      const file = queue.current.shift()!;
      form.append("photo", await shrink(file), file.name.replace(/\.\w+$/, "") + ".jpg");
      try {
        const res = await fetch("/api/pieces", { method: "POST", body: form });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "Upload failed.");
      } catch (e) {
        setError((e as Error).message);
      }
      setProgress((p) => ({ ...p, done: p.done + 1 }));
      router.refresh();
    }
    busy.current = false;
    setProgress({ total: 0, done: 0 });
  };

  const add = (files: FileList | File[]) => {
    const photos = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!photos.length) return;
    setError("");
    queue.current.push(...photos);
    setProgress((p) => ({ ...p, total: p.total + photos.length }));
    void pump();
  };

  const picker = (
    <input
      ref={input}
      type="file"
      accept="image/*"
      multiple
      hidden
      onChange={(e) => {
        if (e.target.files) add(e.target.files);
        e.target.value = "";
      }}
    />
  );

  return { add, pick: () => input.current?.click(), picker, progress, error };
}

export const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");
