import OutfitBuilder from "../outfit-builder";
import { loadBuilder } from "../load";

export const dynamic = "force-dynamic";

export default async function NewOutfit({
  searchParams,
}: {
  searchParams: Promise<{ event?: string; suitcase?: string }>;
}) {
  const { event, suitcase } = await searchParams;
  return <OutfitBuilder {...await loadBuilder({ eventId: event, suitcaseId: suitcase })} />;
}
