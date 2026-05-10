import "server-only";

import type { AuthSessionPayload } from "./auth/types";
import type { BookmarkDto } from "./job-dto";
import {
  createActiveJobByIdPath,
  createActiveUserPath,
  createDeleteJobBookmarkRequest,
  createInsertJobBookmarkRequest,
  createListJobBookmarksPath,
  mapBookmarkRowToDto,
  type BookmarkRow,
} from "./bookmark-requests";
import type { JobRow } from "./jobs";
import { supabaseAdminRestFetch } from "./supabase/rest";

type ActiveUser = {
  id: string;
  deactivated_at: string | null;
};

async function requireActiveUser(session: AuthSessionPayload) {
  const rows = await supabaseAdminRestFetch<ActiveUser[]>({ path: createActiveUserPath(session.userId) });
  return rows[0] ?? null;
}

async function getActivePublishedJob(jobId: string) {
  const rows = await supabaseAdminRestFetch<JobRow[]>({ path: createActiveJobByIdPath(jobId) });
  return rows[0] ?? null;
}

export async function listJobBookmarksForSession(session: AuthSessionPayload): Promise<BookmarkDto[] | null> {
  const user = await requireActiveUser(session);
  if (!user) return null;

  const rows = await supabaseAdminRestFetch<BookmarkRow[]>({ path: createListJobBookmarksPath(session.userId) });
  return rows.map(mapBookmarkRowToDto).filter((item): item is BookmarkDto => item !== null);
}

export async function saveJobBookmarkForSession(session: AuthSessionPayload, jobId: string) {
  const user = await requireActiveUser(session);
  if (!user) return "unauthorized" as const;

  const job = await getActivePublishedJob(jobId);
  if (!job) return "not_found" as const;

  await supabaseAdminRestFetch<unknown>(createInsertJobBookmarkRequest(session.userId, jobId));
  return "saved" as const;
}

export async function deleteJobBookmarkForSession(session: AuthSessionPayload, jobId: string) {
  const user = await requireActiveUser(session);
  if (!user) return "unauthorized" as const;

  await supabaseAdminRestFetch<unknown>(createDeleteJobBookmarkRequest(session.userId, jobId));
  return "deleted" as const;
}
