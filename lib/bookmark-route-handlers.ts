import type { AuthSessionPayload } from "./auth/types";
import { type ApiJsonResult, notFoundResult, unauthorizedResult } from "./api-results";
import type { SavedItemDto } from "./saved-items";

type BookmarkRouteDeps = {
  listBookmarks: (session: AuthSessionPayload) => Promise<SavedItemDto[] | null>;
  saveBookmark: (session: AuthSessionPayload, jobId: string) => Promise<"saved" | "unauthorized" | "not_found">;
  deleteBookmark: (session: AuthSessionPayload, jobId: string) => Promise<"deleted" | "unauthorized">;
};

type TypedBookmarkRouteDeps = {
  saveBookmark: (session: AuthSessionPayload, itemId: string) => Promise<"saved" | "unauthorized" | "not_found">;
  deleteBookmark: (session: AuthSessionPayload, itemId: string) => Promise<"deleted" | "unauthorized">;
};

export async function getBookmarksJson(
  deps: Pick<BookmarkRouteDeps, "listBookmarks">,
  session: AuthSessionPayload,
): Promise<ApiJsonResult> {
  const items = await deps.listBookmarks(session);
  if (!items) return unauthorizedResult();
  return { body: { ok: true, items } };
}

export async function saveJobBookmarkJson(
  deps: Pick<BookmarkRouteDeps, "saveBookmark">,
  session: AuthSessionPayload,
  jobId: string,
): Promise<ApiJsonResult> {
  const result = await deps.saveBookmark(session, jobId);
  if (result === "unauthorized") return unauthorizedResult();
  if (result === "not_found") return notFoundResult("Job is not bookmarkable");
  return { body: { ok: true, saved: true } };
}

export async function deleteJobBookmarkJson(
  deps: Pick<BookmarkRouteDeps, "deleteBookmark">,
  session: AuthSessionPayload,
  jobId: string,
): Promise<ApiJsonResult> {
  const result = await deps.deleteBookmark(session, jobId);
  if (result === "unauthorized") return unauthorizedResult();
  return { body: { ok: true, saved: false } };
}

export async function saveActivityBookmarkJson(
  deps: Pick<TypedBookmarkRouteDeps, "saveBookmark">,
  session: AuthSessionPayload,
  activityId: string,
): Promise<ApiJsonResult> {
  const result = await deps.saveBookmark(session, activityId);
  if (result === "unauthorized") return unauthorizedResult();
  if (result === "not_found") return notFoundResult("Activity is not bookmarkable");
  return { body: { ok: true, saved: true } };
}

export async function deleteActivityBookmarkJson(
  deps: Pick<TypedBookmarkRouteDeps, "deleteBookmark">,
  session: AuthSessionPayload,
  activityId: string,
): Promise<ApiJsonResult> {
  const result = await deps.deleteBookmark(session, activityId);
  if (result === "unauthorized") return unauthorizedResult();
  return { body: { ok: true, saved: false } };
}

export async function saveContentBookmarkJson(
  deps: Pick<TypedBookmarkRouteDeps, "saveBookmark">,
  session: AuthSessionPayload,
  contentId: string,
): Promise<ApiJsonResult> {
  const result = await deps.saveBookmark(session, contentId);
  if (result === "unauthorized") return unauthorizedResult();
  if (result === "not_found") return notFoundResult("Content is not bookmarkable");
  return { body: { ok: true, saved: true } };
}

export async function deleteContentBookmarkJson(
  deps: Pick<TypedBookmarkRouteDeps, "deleteBookmark">,
  session: AuthSessionPayload,
  contentId: string,
): Promise<ApiJsonResult> {
  const result = await deps.deleteBookmark(session, contentId);
  if (result === "unauthorized") return unauthorizedResult();
  return { body: { ok: true, saved: false } };
}
