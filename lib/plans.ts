import { collection } from "./collection";

export type Outfit = { id: string; name: string; pieceIds: string[]; createdAt: string };
// One event on one day; several per day are fine. outfitId links the look for it.
export type CalEvent = { id: string; date: string; time: string; title: string; outfitId: string | null };

// A trip: outfits to bring, plus any extra loose pieces. The packing list is everything in both.
export type Suitcase = {
  id: string;
  name: string;
  startDate: string; // "" if not set
  endDate: string;
  outfitIds: string[];
  pieceIds: string[]; // extra pieces, not part of an outfit
  packedIds: string[]; // pieces ticked off the packing list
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
export const isTime = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$|^$/.test(s);
