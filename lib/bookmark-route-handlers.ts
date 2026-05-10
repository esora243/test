import type { AuthSessionPayload } from "./auth/types";
import type { BookmarkDto } from "./job-dto";

type ApiJsonResult = {
  body: unknown;
  status?: number;
};

type BookmarkRouteDeps = {
  readSession: () => Promise<AuthSessionPayload | null>;
  listBookmarks: (session: AuthSessionPayload) => Promise<BookmarkDto[] | null>;
  saveBookmark: (session: AuthSessionPayload, jobId: string) => Promise<"saved" | "unauthorized" | "not_found">;
  deleteBookmark: (session: AuthSessionPayload, jobId: string) => Promise<"deleted" | "unauthorized">;
};

function unauthorized(): ApiJsonResult {
  return { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 };
}

function notFound(): ApiJsonResult {
  return { body: { ok: false, error: { code: "not_found", message: "Job is not bookmarkable" } }, status: 404 };
}

export async function getBookmarksJson(deps: Pick<BookmarkRouteDeps, "readSession" | "listBookmarks">): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();

  const items = await deps.listBookmarks(session);
  if (!items) return unauthorized();
  return { body: { ok: true, items } };
}

export async function saveJobBookmarkJson(
  deps: Pick<BookmarkRouteDeps, "readSession" | "saveBookmark">,
  jobId: string,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();

  const result = await deps.saveBookmark(session, jobId);
  if (result === "unauthorized") return unauthorized();
  if (result === "not_found") return notFound();
  return { body: { ok: true, saved: true } };
}

export async function deleteJobBookmarkJson(
  deps: Pick<BookmarkRouteDeps, "readSession" | "deleteBookmark">,
  jobId: string,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();

  const result = await deps.deleteBookmark(session, jobId);
  if (result === "unauthorized") return unauthorized();
  return { body: { ok: true, saved: false } };
}
