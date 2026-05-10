import {
  buildTimetableGrid,
  mapTimetableClass,
  PERIODS,
  sortTimetableClasses,
  type SyllabusClassRow,
  TIMETABLE_DAYS,
} from "./timetable-core";
import type { UserTimetableEntryDto } from "./timetable-dto";

const TIMETABLE_CLASS_SELECT =
  "id,class_key,title,instructor,room,location,schedule,source_type,is_official,syllabus_pages!inner(academic_year,term_number,university_id,is_active,universities(name))";

export type UserTimetableEntryRow = {
  id: string;
  created_at: string;
  color_label: string | null;
  display_order: number | null;
  syllabus_class_entries: SyllabusClassRow | SyllabusClassRow[] | null;
};

function firstRelation<T>(relation: T | T[] | null | undefined): T | null {
  if (!relation) return null;
  return Array.isArray(relation) ? relation[0] ?? null : relation;
}

export function createActiveUserPath(userId: string) {
  const params = new URLSearchParams({
    select: "id,university_id,deactivated_at",
    id: `eq.${userId}`,
    deactivated_at: "is.null",
    limit: "1",
  });
  return `users?${params.toString()}`;
}

export function createActiveClassByIdPath(classId: string) {
  const params = new URLSearchParams({
    select: TIMETABLE_CLASS_SELECT,
    id: `eq.${classId}`,
    is_active: "eq.true",
    "syllabus_pages.is_active": "eq.true",
    limit: "1",
  });
  return `syllabus_class_entries?${params.toString()}`;
}

export function canAccessTimetableClass(
  user: { university_id: string | null },
  classRow: { syllabus_pages?: { university_id?: string | null } | { university_id?: string | null }[] | null },
) {
  const page = firstRelation(classRow.syllabus_pages);
  return Boolean(user.university_id && page?.university_id && user.university_id === page.university_id);
}

export function createListUserTimetablePath(userId: string) {
  const params = new URLSearchParams({
    select: `id,created_at,color_label,display_order,syllabus_class_entries!inner(${TIMETABLE_CLASS_SELECT})`,
    user_id: `eq.${userId}`,
    is_active: "eq.true",
    "syllabus_class_entries.is_active": "eq.true",
    "syllabus_class_entries.syllabus_pages.is_active": "eq.true",
    order: "display_order.asc.nullslast,created_at.asc",
  });
  return `user_timetable_entries?${params.toString()}`;
}

export function createUpsertUserTimetableEntryRequest(userId: string, classId: string) {
  return {
    path: "user_timetable_entries?on_conflict=user_id%2Csyllabus_class_entry_id",
    init: {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Prefer: "resolution=merge-duplicates,return=representation",
      },
      body: JSON.stringify({ user_id: userId, syllabus_class_entry_id: classId, is_active: true }),
    } satisfies RequestInit,
  };
}

export function createRemoveUserTimetableEntryRequest(userId: string, classId: string) {
  const params = new URLSearchParams({
    user_id: `eq.${userId}`,
    syllabus_class_entry_id: `eq.${classId}`,
    is_active: "eq.true",
  });
  return {
    path: `user_timetable_entries?${params.toString()}`,
    init: {
      method: "PATCH",
      headers: {
        "content-type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ is_active: false }),
    } satisfies RequestInit,
  };
}

export function mapUserTimetableEntryRow(row: UserTimetableEntryRow): UserTimetableEntryDto | null {
  const classRow = firstRelation(row.syllabus_class_entries);
  if (!classRow) return null;

  const item = mapTimetableClass(classRow);
  if (!item) return null;

  return {
    id: row.id,
    classId: item.id,
    class: item,
    colorLabel: row.color_label,
    displayOrder: row.display_order,
    addedAt: row.created_at,
  };
}

export function buildUserTimetableResponse(entries: UserTimetableEntryDto[]) {
  const items = sortTimetableClasses(entries.map((entry) => entry.class));
  return {
    days: TIMETABLE_DAYS,
    periods: PERIODS,
    entries,
    items,
    grid: buildTimetableGrid(items),
  };
}
