import { notFound } from "next/navigation";
import { getCachedContentBySlug } from "@/lib/public-cache";
import { ContentDetailClient } from "./ContentDetailClient";
import { SavedItemsBoundary } from "@/components/SavedItemsBoundary";

export default async function ContentDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const item = await getCachedContentBySlug(slug).catch(() => null);
  if (!item) notFound(); return <SavedItemsBoundary><ContentDetailClient item={item}/></SavedItemsBoundary>;
}
