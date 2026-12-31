import { collection } from "./collection";

export type Outfit = { id: string; name: string; pieceIds: string[]; createdAt: string };
// One event on one day; several per day are fine. outfitId links the look for it.
export type CalEvent = { id: string; date: string; time: string; title: string; outfitId: string | null };

export const outfits = collection<Outfit>("outfits");
export const events = collection<CalEvent>("events");

export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const isTime = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$|^$/.test(s);
