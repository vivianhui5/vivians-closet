import { notFound } from "next/navigation";
import { outfits } from "@/lib/plans";
import OutfitBuilder from "../outfit-builder";
import { loadBuilder } from "../load";

export const dynamic = "force-dynamic";

export default async function EditOutfit({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ suitcase?: string }>;
}) {
  const outfit = await outfits.get((await params).id);
  if (!outfit) notFound();
  const { suitcase } = await searchParams;
  return <OutfitBuilder {...await loadBuilder({ suitcaseId: suitcase })} outfit={outfit} />;
}
