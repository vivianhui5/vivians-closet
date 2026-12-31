import { collection } from "./collection";

// Outfits have no names: a label lives where it is worn (a calendar day, a suitcase).
export type Outfit = { id: string; name?: string; pieceIds: string[]; createdAt: string };
// An outfit planned for a day (several a day, in order), or parked in the unplanned bank (date "").
// title is an optional label like "Dinner". time is from older versions and no longer shown.
export type CalEvent = {
  id: string;
  date: string;
  title: string;
  outfitId: string | null;
  order?: number;
  time?: string;
};

export { byOrder } from "./event-order";

// A trip: outfits to bring, plus any extra loose pieces.
export type Suitcase = {
  id: string;
  name: string;
  startDate: string; // "" if not set
  endDate: string;
  outfitIds: string[];
  pieceIds: string[]; // extra pieces, not part of an outfit
  labels?: Record<string, string>; // outfit id -> label, e.g. "Museum day"
  createdAt: string;
};

export const outfits = collection<Outfit>("outfits");
export const suitcases = collection<Suitcase>("suitcases");

// Every piece going in the suitcase, outfits first, no repeats.
export const suitcasePieceIds = (s: Suitcase, all: Outfit[]) => {
  const byId = new Map(all.map((o) => [o.id, o]));
  return [...new Set([...s.outfitIds.flatMap((id) => byId.get(id)?.pieceIds ?? []), ...s.pieceIds])];
};
export const events = collection<CalEvent>("events");

export const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
