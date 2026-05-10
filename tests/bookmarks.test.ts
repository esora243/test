import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  createActiveJobByIdPath,
  createDeleteJobBookmarkRequest,
  createInsertJobBookmarkRequest,
  createListJobBookmarksPath,
  mapBookmarkRowToDto,
} from "../lib/bookmark-requests";
import { deleteJobBookmarkJson, getBookmarksJson, saveJobBookmarkJson } from "../lib/bookmark-route-handlers";
import type { JobRow } from "../lib/jobs";

function jobRow(overrides: Partial<JobRow> = {}): JobRow {
  return {
    id: "job-1",
    slug: "sample-job",
    title: "Sample Job",
    location_pref: "静岡県",
    location_detail: "浜松市",
    summary: "Summary",
    description_md: "Description",
    published_at: "2026-05-01T00:00:00.000Z",
    salary_min: 1200,
    salary_display: "時給1,200円",
    work_schedule: "週1日",
    company_name: "Sample Clinic",
    company_type: "clinic",
    requirements_summary: "医学部生",
    requirements_list: ["医学部生"],
    benefits: ["交通費支給"],
    apply_url: "https://example.com/apply",
    external_source: "cms",
    external_id: "external-1",
    external_slug: "sample-job",
    source_last_modified_at: null,
    synced_at: "2026-05-01T00:00:00.000Z",
    job_categories: { code: "clinical", name: "臨床" },
    employment_types: { code: "part_time", name: "アルバイト" },
    ...overrides,
  };
}

test("active job lookup rejects inactive and unpublished jobs by query condition", () => {
  const path = decodeURIComponent(createActiveJobByIdPath("job-1", new Date("2026-05-10T00:00:00.000Z")));

  assert.match(path, /^jobs\?/);
  assert.match(path, /id=eq\.job-1/);
  assert.match(path, /is_active=eq\.true/);
  assert.match(path, /published_at\.is\.null/);
  assert.match(path, /published_at\.lte\.2026-05-10T00:00:00\.000Z/);
});

test("bookmark list is scoped to the session user and job bookmarks only", () => {
  const path = decodeURIComponent(createListJobBookmarksPath("user-1", new Date("2026-05-10T00:00:00.000Z")));

  assert.match(path, /^bookmarks\?/);
  assert.match(path, /user_id=eq\.user-1/);
  assert.match(path, /content_type=eq\.job/);
  assert.match(path, /jobs!inner/);
  assert.match(path, /jobs\.is_active=eq\.true/);
  assert.match(path, /jobs\.or=\(published_at\.is\.null,published_at\.lte\.2026-05-10T00:00:00\.000Z\)/);
});

test("bookmark save uses an idempotent job-only upsert payload", () => {
  const request = createInsertJobBookmarkRequest("user-1", "job-1");

  assert.equal(request.path, "bookmarks?on_conflict=user_id%2Ccontent_type%2Cjob_id");
  assert.equal(request.init.method, "POST");
  assert.deepEqual(JSON.parse(String(request.init.body)), {
    user_id: "user-1",
    content_type: "job",
    source_system: "cms",
    job_id: "job-1",
  });
  assert.match(String((request.init.headers as Record<string, string>).Prefer), /resolution=ignore-duplicates/);
});

test("bookmark delete is idempotently scoped to the session user and job id", () => {
  const request = createDeleteJobBookmarkRequest("user-1", "job-1");
  const path = decodeURIComponent(request.path);

  assert.equal(request.init.method, "DELETE");
  assert.match(path, /^bookmarks\?/);
  assert.match(path, /user_id=eq\.user-1/);
  assert.match(path, /content_type=eq\.job/);
  assert.match(path, /job_id=eq\.job-1/);
});

test("bookmark delete does not require the job to remain publicly bookmarkable", () => {
  const implementation = readFileSync(join(process.cwd(), "lib/bookmarks.ts"), "utf8");
  const deleteFunction = implementation.match(/export async function deleteJobBookmarkForSession[\s\S]*?\n}/)?.[0] ?? "";

  assert.doesNotMatch(deleteFunction, /getActivePublishedJob/);
  assert.match(deleteFunction, /createDeleteJobBookmarkRequest/);
});

test("bookmark rows map to saved job DTOs without campaign sync", () => {
  const dto = mapBookmarkRowToDto({ id: "bookmark-1", created_at: "2026-05-10T00:00:00.000Z", jobs: jobRow() });

  assert.deepEqual(dto, {
    id: "bookmark-1",
    type: "job",
    savedAt: "2026-05-10T00:00:00.000Z",
    job: {
      id: "job-1",
      slug: "sample-job",
      title: "Sample Job",
      category: { code: "clinical", name: "臨床" },
      employmentType: { code: "part_time", name: "アルバイト" },
      prefecture: "静岡県",
      location: "浜松市",
      salaryMin: 1200,
      salaryDisplay: "時給1,200円",
      schedule: "週1日",
      companyName: "Sample Clinic",
      companyType: "clinic",
      requirements: "医学部生",
      summary: "Summary",
      publishedAt: "2026-05-01T00:00:00.000Z",
      isSaved: true,
    },
  });
});

test("bookmark routes require a session before personal data access", () => {
  const listRoute = readFileSync(join(process.cwd(), "app/api/me/bookmarks/route.ts"), "utf8");
  const itemRoute = readFileSync(join(process.cwd(), "app/api/me/bookmarks/jobs/[jobId]/route.ts"), "utf8");

  assert.match(listRoute, /readSessionFromCookies/);
  assert.match(listRoute, /status: 401/);
  assert.match(itemRoute, /readSessionFromCookies/);
  assert.match(itemRoute, /status: 401/);
});

test("bookmark JSON handlers do not touch personal data dependencies without a session", async () => {
  let calls = 0;
  const readSession = async () => null;

  assert.deepEqual(
    await getBookmarksJson({
      readSession,
      listBookmarks: async () => {
        calls += 1;
        return [];
      },
    }),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.deepEqual(
    await saveJobBookmarkJson({
      readSession,
      saveBookmark: async () => {
        calls += 1;
        return "saved";
      },
    }, "job-1"),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.deepEqual(
    await deleteJobBookmarkJson({
      readSession,
      deleteBookmark: async () => {
        calls += 1;
        return "deleted";
      },
    }, "job-1"),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.equal(calls, 0);
});

test("bookmark JSON handlers preserve POST not-found and DELETE idempotency contracts", async () => {
  const session = { userId: "user-1" };

  assert.deepEqual(
    await saveJobBookmarkJson({
      readSession: async () => session,
      saveBookmark: async () => "not_found",
    }, "inactive-job"),
    { body: { ok: false, error: { code: "not_found", message: "Job is not bookmarkable" } }, status: 404 },
  );
  assert.deepEqual(
    await deleteJobBookmarkJson({
      readSession: async () => session,
      deleteBookmark: async () => "deleted",
    }, "stale-job"),
    { body: { ok: true, saved: false } },
  );
});
