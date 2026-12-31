import { listCategories } from "@/lib/category-store";
import { resumeStale } from "@/lib/processor";
import { listPieces } from "@/lib/store";
import ReviewList from "./review-list";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function ReviewPage() {
  await resumeStale();
  const [all, categories] = await Promise.all([listPieces(), listCategories()]);
  // Oldest first, so they come back in the order they were uploaded.
  const pieces = all.filter((p) => p.status === "processing" || p.status === "review").reverse();
  return <ReviewList pieces={pieces} categories={categories} hasKey={Boolean(process.env.GEMINI_API_KEY?.trim())} />;
}
