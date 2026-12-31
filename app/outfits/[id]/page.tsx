import { notFound } from "next/navigation";
import { outfits } from "@/lib/plans";
import OutfitBuilder from "../outfit-builder";
import { loadBuilder } from "../load";

export const dynamic = "force-dynamic";

export default async function EditOutfit({ params }: { params: Promise<{ id: string }> }) {
  const outfit = await outfits.get((await params).id);
  if (!outfit) notFound();
  return <OutfitBuilder {...await loadBuilder()} outfit={outfit} />;
}
