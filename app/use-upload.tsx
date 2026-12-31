"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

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
      form.append("photo", queue.current.shift()!);
      try {
        const res = await fetch("/api/pieces", { method: "POST", body: form });
        const body = await res.json();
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
