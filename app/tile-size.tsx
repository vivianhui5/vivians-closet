"use client";

import { useEffect, useState } from "react";

// How many pieces fit on screen: large tiles, then about 20, 50 or 100 at a time. Remembered per browser.
export const SIZES = [
  { key: "l", label: "Large", grid: 2 },
  { key: "20", label: "20", grid: 3 },
  { key: "50", label: "50", grid: 4 },
  { key: "100", label: "100", grid: 5 },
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
    <span className="sizes icons" role="group" aria-label="Tile size">
      {SIZES.map((s) => (
        <button
          key={s.key}
          className={size === s.key ? "on" : ""}
          aria-pressed={size === s.key}
          title={s.key === "l" ? "Large tiles" : `About ${s.label} on screen`}
          aria-label={s.key === "l" ? "Large tiles" : `About ${s.label} on screen`}
          onClick={() => choose(s.key)}
        >
          <GridIcon n={s.grid} />
        </button>
      ))}
    </span>
  );
}

// Closet page: how many category tiles per row, picked from little grid icons instead of numbers.
export const DENSITIES = [
  { key: "3", grid: 2, title: "Bigger tiles" },
  { key: "4", grid: 3, title: "Regular tiles" },
  { key: "6", grid: 4, title: "Smaller tiles" },
  { key: "8", grid: 5, title: "Smallest tiles" },
] as const;
export type Density = (typeof DENSITIES)[number]["key"];

export function useDensity(storageKey: string) {
  const [density, setDensity] = useState<Density>("4");
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (DENSITIES.some((d) => d.key === saved)) setDensity(saved as Density);
  }, [storageKey]);
  const choose = (d: Density) => {
    setDensity(d);
    localStorage.setItem(storageKey, d);
  };
  return { density, choose };
}

function GridIcon({ n }: { n: number }) {
  const gap = 1.5;
  const cell = (14 - gap * (n - 1)) / n;
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      {Array.from({ length: n * n }, (_, i) => (
        <rect
          key={i}
          x={(i % n) * (cell + gap)}
          y={Math.floor(i / n) * (cell + gap)}
          width={cell}
          height={cell}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

export function DensityPicker({ density, choose }: { density: Density; choose: (d: Density) => void }) {
  return (
    <span className="sizes icons" role="group" aria-label="Tile size">
      {DENSITIES.map((d) => (
        <button
          key={d.key}
          className={density === d.key ? "on" : ""}
          aria-pressed={density === d.key}
          aria-label={d.title}
          title={d.title}
          onClick={() => choose(d.key)}
        >
          <GridIcon n={d.grid} />
        </button>
      ))}
    </span>
  );
}
