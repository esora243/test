import { notFound } from "next/navigation";
import { getCachedActivityBySlug } from "@/lib/public-cache";
import { ActivityDetailClient } from "./ActivityDetailClient";
import { SavedItemsBoundary } from "@/components/SavedItemsBoundary";

export default async function ActivityDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = await getCachedActivityBySlug(slug).catch(() => null);
  if (!item) notFound();
  return <SavedItemsBoundary><ActivityDetailClient item={item} /></SavedItemsBoundary>;
}
