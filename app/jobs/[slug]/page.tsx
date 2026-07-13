import { SavedItemsBoundary } from "@/components/SavedItemsBoundary";
import type { JobDetailDto } from "@/lib/job-dto";
import { getCachedJobBySlug } from "@/lib/public-cache";
import { JobDetailPageClient } from "@/app/jobs/[slug]/JobDetailPageClient";

type JobDetailPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function JobDetailPage({ params }: JobDetailPageProps) {
  const { slug } = await params;
  let initialJob: JobDetailDto | null = null;
  let initialLoadError: string | null = null;

  try {
    initialJob = await getCachedJobBySlug(slug);
  } catch {
    initialLoadError = "求人の取得に失敗しました";
  }

  return (
    <SavedItemsBoundary>
      <JobDetailPageClient initialJob={initialJob} initialLoadError={initialLoadError} />
    </SavedItemsBoundary>
  );
}
