import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  addClassResourceJson,
  addClassTaskJson,
  getClassMemoJson,
  listClassResourcesJson,
  putClassTaskStatusJson,
  upsertClassTagsJson,
} from "../lib/class-detail-route-handlers";
import {
  canAccessClass,
  createActiveClassAccessPath,
  createActiveTaskClassAccessPath,
  createInsertClassResourceRequest,
  createListClassResourcesPath,
  createUpsertClassTagsRequest,
  createUpsertClassMemoRequest,
  createUpsertTaskStatusRequest,
  mapMemoRow,
  mapResourceRow,
  mapTagRow,
  mapTaskRow,
} from "../lib/class-detail-requests";

test("class detail access checks require an active class page from the same university", () => {
  const path = decodeURIComponent(createActiveClassAccessPath("class-1"));

  assert.match(path, /^syllabus_class_entries\?/);
  assert.match(path, /id=eq\.class-1/);
  assert.match(path, /is_active=eq\.true/);
  assert.match(path, /syllabus_pages!inner/);
  assert.match(path, /syllabus_pages\.is_active=eq\.true/);
  assert.equal(
    canAccessClass(
      { id: "user-1", university_id: "univ-1", deactivated_at: null },
      { id: "class-1", syllabus_pages: { university_id: "univ-1", is_active: true } },
    ),
    true,
  );
  assert.equal(
    canAccessClass(
      { id: "user-1", university_id: "univ-1", deactivated_at: null },
      { id: "class-1", syllabus_pages: { university_id: "univ-2", is_active: true } },
    ),
    false,
  );
});

test("class resources list is class scoped and active only", () => {
  const path = decodeURIComponent(createListClassResourcesPath("class-1"));

  assert.match(path, /^syllabus_class_resources\?/);
  assert.match(path, /syllabus_class_entry_id=eq\.class-1/);
  assert.match(path, /is_active=eq\.true/);
});

test("class resource insert records session user as creator and updater", () => {
  const request = createInsertClassResourceRequest("user-1", "class-1", {
    type: "zoom_url",
    title: "Zoom",
    url: "https://example.com/zoom",
  });

  assert.equal(request.path, "syllabus_class_resources");
  assert.equal(request.init.method, "POST");
  assert.deepEqual(JSON.parse(String(request.init.body)), {
    syllabus_class_entry_id: "class-1",
    resource_type: "zoom_url",
    title: "Zoom",
    url: "https://example.com/zoom",
    created_by_user_id: "user-1",
    updated_by_user_id: "user-1",
  });
});

test("personal memo and tag writes are scoped by session user and class", () => {
  const memo = createUpsertClassMemoRequest("user-1", "class-1", "memo");
  assert.equal(memo.path, "user_class_memos?on_conflict=user_id%2Csyllabus_class_entry_id");
  assert.deepEqual(JSON.parse(String(memo.init.body)), { user_id: "user-1", syllabus_class_entry_id: "class-1", body: "memo" });

  const tags = createUpsertClassTagsRequest("user-1", "class-1", [{ label: "重要", color: "#ff6699" }]);
  assert.equal(tags.path, "user_class_tags?on_conflict=user_id%2Csyllabus_class_entry_id%2Clabel");
  assert.equal(tags.init.method, "POST");
  assert.match(String((tags.init.headers as Record<string, string>).Prefer), /resolution=merge-duplicates/);
  assert.deepEqual(JSON.parse(String(tags.init.body)), [
    { user_id: "user-1", syllabus_class_entry_id: "class-1", label: "重要", color: "#ff6699" },
  ]);
});

test("task status write is own-user scoped and task access checks active class page", () => {
  const accessPath = decodeURIComponent(createActiveTaskClassAccessPath("task-1"));
  assert.match(accessPath, /^syllabus_class_tasks\?/);
  assert.match(accessPath, /id=eq\.task-1/);
  assert.match(accessPath, /is_active=eq\.true/);
  assert.match(accessPath, /syllabus_class_entries\.is_active=eq\.true/);
  assert.match(accessPath, /syllabus_class_entries\.syllabus_pages\.is_active=eq\.true/);

  const request = createUpsertTaskStatusRequest("user-1", "task-1", "submitted", "2026-05-10T00:00:00.000Z");
  assert.equal(request.path, "user_class_task_statuses?on_conflict=user_id%2Csyllabus_class_task_id");
  assert.deepEqual(JSON.parse(String(request.init.body)), {
    user_id: "user-1",
    syllabus_class_task_id: "task-1",
    status: "submitted",
    completed_at: "2026-05-10T00:00:00.000Z",
  });
});

test("class detail rows map to DTOs without raw ownership fields", () => {
  assert.deepEqual(
    mapResourceRow({
      id: "resource-1",
      resource_type: "material_url",
      title: null,
      url: "https://example.com/material",
      created_at: "2026-05-10T00:00:00.000Z",
      updated_at: "2026-05-10T00:00:00.000Z",
    }),
    {
      id: "resource-1",
      type: "material_url",
      title: null,
      url: "https://example.com/material",
      createdAt: "2026-05-10T00:00:00.000Z",
      updatedAt: "2026-05-10T00:00:00.000Z",
    },
  );
  assert.equal(mapTaskRow({ id: "task-1", title: "課題", description: null, due_at: null, created_at: "c", updated_at: "u", user_class_task_statuses: { status: "todo" } }).status, "todo");
  assert.deepEqual(mapMemoRow("class-1", null), { classId: "class-1", body: "", updatedAt: null });
  assert.equal(mapTagRow({ id: "tag-1", syllabus_class_entry_id: "class-1", label: "重要", color: null, created_at: "c", updated_at: "u" }).classId, "class-1");
});

test("class detail JSON handlers do not touch dependencies without a session", async () => {
  let calls = 0;
  const readSession = async () => null;

  assert.deepEqual(
    await listClassResourcesJson({
      readSession,
      listResources: async () => {
        calls += 1;
        return [];
      },
    }, "class-1"),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.deepEqual(
    await getClassMemoJson({
      readSession,
      getMemo: async () => {
        calls += 1;
        return null;
      },
    }, "class-1"),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.deepEqual(
    await putClassTaskStatusJson({
      readSession,
      putTaskStatus: async () => {
        calls += 1;
        return "updated";
      },
    }, "task-1", { status: "submitted" }),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.equal(calls, 0);
});

test("class detail JSON handlers reject invalid inputs and preserve not-found contracts", async () => {
  const session = { userId: "user-1" };

  assert.equal(
    (await addClassResourceJson({
      readSession: async () => session,
      addResource: async () => "created",
    }, "class-1", { type: "zoom_url", url: "javascript:alert(1)" })).status,
    400,
  );
  assert.deepEqual(
    await upsertClassTagsJson({
      readSession: async () => session,
      upsertTags: async () => null,
    }, "class-1", { tags: [{ label: "重要" }] }),
    { body: { ok: false, error: { code: "not_found", message: "Class or task is not available" } }, status: 404 },
  );
  assert.equal(
    (await putClassTaskStatusJson({
      readSession: async () => session,
      putTaskStatus: async () => "updated",
    }, "task-1", { status: "done" })).status,
    400,
  );
  assert.equal(
    (await addClassTaskJson({
      readSession: async () => session,
      addTask: async () => "created",
    }, "class-1", { title: "課題", dueAt: "2026-05-10T09:00" })).status,
    400,
  );
});

test("class task dueAt requires an explicit timezone before normalization", async () => {
  const session = { userId: "user-1" };
  let capturedDueAt: string | null = null;

  const result = await addClassTaskJson({
    readSession: async () => session,
    addTask: async (_session, _classId, input) => {
      capturedDueAt = input.dueAt;
      return "created";
    },
  }, "class-1", { title: "課題", dueAt: "2026-05-10T09:00:00+09:00" });

  assert.deepEqual(result, { body: { ok: true, created: true } });
  assert.equal(capturedDueAt, "2026-05-10T00:00:00.000Z");
});

test("class detail routes require a session before class data access", () => {
  const routes = [
    "app/api/syllabus/classes/[classId]/resources/route.ts",
    "app/api/syllabus/classes/[classId]/tasks/route.ts",
    "app/api/me/class-memos/[classId]/route.ts",
    "app/api/me/class-tags/[classId]/route.ts",
    "app/api/me/class-task-statuses/[taskId]/route.ts",
  ];

  for (const route of routes) {
    const source = readFileSync(join(process.cwd(), route), "utf8");
    assert.match(source, /readSessionFromCookies/);
    assert.match(source, /status: 401/);
  }
});
