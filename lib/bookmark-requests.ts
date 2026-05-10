import type { BookmarkDto } from "./job-dto";
import { JOB_SELECT, mapJobListItem, type JobRow } from "./jobs";

export type BookmarkRow = {
  id: string;
  created_at: string;
  jobs: JobRow | JobRow[] | null;
};

function firstRelation<T>(relation: T | T[] | null | undefined): T | null {
  if (!relation) return null;
  return Array.isArray(relation) ? relation[0] ?? null : relation;
}

function publishedFilter(now = new Date()) {
  return `(published_at.is.null,published_at.lte.${now.toISOString()})`;
}

export function createActiveUserPath(userId: string) {
  const params = new URLSearchParams({
    select: "id,deactivated_at",
    id: `eq.${userId}`,
    deactivated_at: "is.null",
    limit: "1",
  });
  return `users?${params.toString()}`;
}

export function createActiveJobByIdPath(jobId: string, now = new Date()) {
  const params = new URLSearchParams({
    select: JOB_SELECT,
    id: `eq.${jobId}`,
    is_active: "eq.true",
    or: publishedFilter(now),
    limit: "1",
  });
  return `jobs?${params.toString()}`;
}

export function createListJobBookmarksPath(userId: string, now = new Date()) {
  const params = new URLSearchParams({
    select: `id,created_at,jobs!inner(${JOB_SELECT})`,
    user_id: `eq.${userId}`,
    content_type: "eq.job",
    "jobs.is_active": "eq.true",
    "jobs.or": publishedFilter(now),
    order: "created_at.desc",
  });
  return `bookmarks?${params.toString()}`;
}

export function createInsertJobBookmarkRequest(userId: string, jobId: string) {
  return {
    path: "bookmarks?on_conflict=user_id%2Ccontent_type%2Cjob_id",
    init: {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Prefer: "resolution=ignore-duplicates,return=representation",
      },
      body: JSON.stringify({ user_id: userId, content_type: "job", source_system: "cms", job_id: jobId }),
    } satisfies RequestInit,
  };
}

export function createDeleteJobBookmarkRequest(userId: string, jobId: string) {
  const params = new URLSearchParams({
    user_id: `eq.${userId}`,
    content_type: "eq.job",
    job_id: `eq.${jobId}`,
  });
  return {
    path: `bookmarks?${params.toString()}`,
    init: { method: "DELETE", headers: { Prefer: "return=minimal" } } satisfies RequestInit,
  };
}

export function mapBookmarkRowToDto(row: BookmarkRow): BookmarkDto | null {
  const job = firstRelation(row.jobs);
  if (!job) return null;
  return {
    id: row.id,
    type: "job",
    job: mapJobListItem(job, true),
    savedAt: row.created_at,
  };
}
