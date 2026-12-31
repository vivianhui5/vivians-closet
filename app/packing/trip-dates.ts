import { fmt } from "@/lib/dates";

export const tripDates = (start: string, end: string) => {
  const f = (d: string) => fmt(d, { month: "short", day: "numeric" });
  if (start && end) return start === end ? f(start) : `${f(start)} – ${f(end)}`;
  return start ? `From ${f(start)}` : end ? `Until ${f(end)}` : "";
};
