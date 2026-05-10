import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  addUserTimetableClassJson,
  getUserTimetableJson,
  removeUserTimetableClassJson,
} from "../lib/timetable-route-handlers";
import {
  buildUserTimetableResponse,
  canAccessTimetableClass,
  createActiveClassByIdPath,
  createListUserTimetablePath,
  createRemoveUserTimetableEntryRequest,
  createUpsertUserTimetableEntryRequest,
  mapUserTimetableEntryRow,
  type UserTimetableEntryRow,
} from "../lib/timetable-requests";

function entryRow(overrides: Partial<UserTimetableEntryRow> = {}): UserTimetableEntryRow {
  return {
    id: "entry-1",
    created_at: "2026-05-10T00:00:00.000Z",
    color_label: null,
    display_order: null,
    syllabus_class_entries: {
      id: "class-1",
      class_key: "hmu-2026-1-mon-1",
      title: "解剖学",
      instructor: "山田 太郎",
      room: "講義室A",
      location: "浜松",
      schedule: { day: "月", period: 1, starts_at: "08:40", ends_at: "10:10" },
      source_type: "official_pdf",
      is_official: true,
      syllabus_pages: {
        academic_year: 2026,
        term_number: 1,
        universities: { name: "浜松医科大学" },
        university_id: "univ-1",
      },
    },
    ...overrides,
  };
}

test("personal timetable list is scoped to the session user and active entries", () => {
  const path = decodeURIComponent(createListUserTimetablePath("user-1"));

  assert.match(path, /^user_timetable_entries\?/);
  assert.match(path, /user_id=eq\.user-1/);
  assert.match(path, /is_active=eq\.true/);
  assert.match(path, /syllabus_class_entries!inner/);
  assert.match(path, /syllabus_class_entries\.is_active=eq\.true/);
  assert.match(path, /syllabus_class_entries\.syllabus_pages\.is_active=eq\.true/);
});

test("active class lookup rejects inactive classes before personal timetable insert", () => {
  const path = decodeURIComponent(createActiveClassByIdPath("class-1"));

  assert.match(path, /^syllabus_class_entries\?/);
  assert.match(path, /id=eq\.class-1/);
  assert.match(path, /is_active=eq\.true/);
  assert.match(path, /syllabus_pages\.is_active=eq\.true/);
  assert.match(path, /university_id/);
  assert.equal(
    canAccessTimetableClass(
      { university_id: "univ-1" },
      { syllabus_pages: { university_id: "univ-1" } },
    ),
    true,
  );
  assert.equal(
    canAccessTimetableClass(
      { university_id: "univ-1" },
      { syllabus_pages: { university_id: "univ-2" } },
    ),
    false,
  );
});

test("personal timetable add is idempotent and scoped to session user", () => {
  const request = createUpsertUserTimetableEntryRequest("user-1", "class-1");

  assert.equal(request.path, "user_timetable_entries?on_conflict=user_id%2Csyllabus_class_entry_id");
  assert.equal(request.init.method, "POST");
  assert.deepEqual(JSON.parse(String(request.init.body)), {
    user_id: "user-1",
    syllabus_class_entry_id: "class-1",
    is_active: true,
  });
  assert.match(String((request.init.headers as Record<string, string>).Prefer), /resolution=merge-duplicates/);
});

test("personal timetable add checks same-university access before upsert", () => {
  const source = readFileSync(join(process.cwd(), "lib/personal-timetable.ts"), "utf8");
  const accessCheck = source.indexOf("canAccessTimetableClass(user, classRow)");
  const upsert = source.indexOf("createUpsertUserTimetableEntryRequest(session.userId, classId)");

  assert.ok(accessCheck > -1);
  assert.ok(upsert > -1);
  assert.ok(accessCheck < upsert);
});

test("personal timetable list filters existing cross-university rows", () => {
  const source = readFileSync(join(process.cwd(), "lib/personal-timetable.ts"), "utf8");
  const rowsRead = source.indexOf("createListUserTimetablePath(session.userId)");
  const listAccessCheck = source.indexOf("canAccessTimetableClass(user, classRow)");
  const mapRows = source.indexOf(".map(mapUserTimetableEntryRow)");

  assert.ok(rowsRead > -1);
  assert.ok(listAccessCheck > -1);
  assert.ok(mapRows > -1);
  assert.ok(rowsRead < listAccessCheck);
  assert.ok(listAccessCheck < mapRows);
  assert.equal(
    mapUserTimetableEntryRow(entryRow({
      syllabus_class_entries: {
        ...entryRow().syllabus_class_entries as NonNullable<UserTimetableEntryRow["syllabus_class_entries"]>,
        syllabus_pages: { academic_year: 2026, term_number: 1, university_id: "univ-2", universities: { name: "Other" } },
      },
    }))?.class.universityName,
    "Other",
  );
  assert.equal(
    canAccessTimetableClass(
      { university_id: "univ-1" },
      { syllabus_pages: { university_id: "univ-2" } },
    ),
    false,
  );
});

test("personal timetable remove is idempotently scoped to session user and class", () => {
  const request = createRemoveUserTimetableEntryRequest("user-1", "class-1");
  const path = decodeURIComponent(request.path);

  assert.equal(request.init.method, "PATCH");
  assert.match(path, /^user_timetable_entries\?/);
  assert.match(path, /user_id=eq\.user-1/);
  assert.match(path, /syllabus_class_entry_id=eq\.class-1/);
  assert.match(path, /is_active=eq\.true/);
  assert.deepEqual(JSON.parse(String(request.init.body)), { is_active: false });
});

test("personal timetable rows map into entries and grid without exposing raw table rows", () => {
  const entry = mapUserTimetableEntryRow(entryRow());
  assert.ok(entry);

  const response = buildUserTimetableResponse([entry]);

  assert.equal(response.entries[0].id, "entry-1");
  assert.equal(response.entries[0].classId, "class-1");
  assert.equal(response.items[0].id, "class-1");
  assert.equal(response.grid["月"][1].id, "class-1");
});

test("personal timetable routes require a session before personal data access", () => {
  const listRoute = readFileSync(join(process.cwd(), "app/api/me/timetable/route.ts"), "utf8");
  const itemRoute = readFileSync(join(process.cwd(), "app/api/me/timetable/classes/[classId]/route.ts"), "utf8");

  assert.match(listRoute, /readSessionFromCookies/);
  assert.match(listRoute, /status: 401/);
  assert.match(itemRoute, /readSessionFromCookies/);
  assert.match(itemRoute, /status: 401/);
});

test("personal timetable JSON handlers do not touch dependencies without a session", async () => {
  let calls = 0;
  const readSession = async () => null;

  assert.deepEqual(
    await getUserTimetableJson({
      readSession,
      listTimetable: async () => {
        calls += 1;
        return null;
      },
    }),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.deepEqual(
    await addUserTimetableClassJson({
      readSession,
      addClass: async () => {
        calls += 1;
        return "added";
      },
    }, { classId: "class-1" }),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.deepEqual(
    await removeUserTimetableClassJson({
      readSession,
      removeClass: async () => {
        calls += 1;
        return "removed";
      },
    }, "class-1"),
    { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 },
  );
  assert.equal(calls, 0);
});

test("personal timetable JSON handlers preserve inactive class and remove-missing contracts", async () => {
  const session = { userId: "user-1" };

  assert.deepEqual(
    await addUserTimetableClassJson({
      readSession: async () => session,
      addClass: async () => "not_found",
    }, { classId: "inactive-class" }),
    { body: { ok: false, error: { code: "not_found", message: "Class is not available" } }, status: 404 },
  );
  assert.deepEqual(
    await removeUserTimetableClassJson({
      readSession: async () => session,
      removeClass: async () => "removed",
    }, "missing-class"),
    { body: { ok: true, removed: true } },
  );
});
