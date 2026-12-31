import type { CalEvent } from "./plans";

// Order within a day: the drag order, then (for older entries) the time they had.
export const byOrder = (a: CalEvent, b: CalEvent) =>
  (a.order ?? 1e9) - (b.order ?? 1e9) || (a.time || "99").localeCompare(b.time || "99");
