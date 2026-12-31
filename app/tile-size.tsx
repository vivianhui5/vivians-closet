"use client";

import { useEffect, useState } from "react";

// How many pieces fit on screen: large tiles, then about 20, 50 or 100 at a time. Remembered per browser.
export const SIZES = [
  { key: "l", label: "Large" },
  { key: "20", label: "20" },
  { key: "50", label: "50" },
  { key: "100", label: "100" },
] as const;
export type Size = (typeof SIZES)[number]["key"];

export function useTileSize(storageKey: string) {
  const [size, setSize] = useState<Size>("l");
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (SIZES.some((s) => s.key === saved)) setSize(saved as Size);
  }, [storageKey]);
  const choose = (s: Size) => {
    setSize(s);
    localStorage.setItem(storageKey, s);
  };
  return { size, choose, small: size === "50" || size === "100" }; // small: names hide, hover shows them
}

export function SizePicker({ size, choose }: { size: Size; choose: (s: Size) => void }) {
  return (
    <span className="sizes" role="group" aria-label="Tile size">
      {SIZES.map((s) => (
        <button
          key={s.key}
          className={size === s.key ? "on" : ""}
          aria-pressed={size === s.key}
          title={s.key === "l" ? "Large tiles" : `About ${s.label} on screen`}
          onClick={() => choose(s.key)}
        >
          {s.label}
        </button>
      ))}
    </span>
  );
}
