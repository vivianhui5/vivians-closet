import OutfitBuilder from "../outfit-builder";
import { loadBuilder } from "../load";

export const dynamic = "force-dynamic";

export default async function NewOutfit({ searchParams }: { searchParams: Promise<{ event?: string }> }) {
  const { event } = await searchParams;
  return <OutfitBuilder {...await loadBuilder(event)} />;
}
