import "server-only";

import type { AuthSessionPayload } from "./auth/types";
import {
  buildUserTimetableResponse,
  canAccessTimetableClass,
  createActiveClassByIdPath,
  createActiveUserPath,
  createListUserTimetablePath,
  createRemoveUserTimetableEntryRequest,
  createUpsertUserTimetableEntryRequest,
  mapUserTimetableEntryRow,
  type UserTimetableEntryRow,
} from "./timetable-requests";
import type { SyllabusClassRow } from "./timetable-core";
import type { UserTimetableResponse } from "./timetable-dto";
import { supabaseAdminRestFetch } from "./supabase/rest";

type ActiveUser = {
  id: string;
  university_id: string | null;
  deactivated_at: string | null;
};

async function requireActiveUser(session: AuthSessionPayload) {
  const rows = await supabaseAdminRestFetch<ActiveUser[]>({ path: createActiveUserPath(session.userId) });
  return rows[0] ?? null;
}

async function getActiveClass(classId: string) {
  const rows = await supabaseAdminRestFetch<SyllabusClassRow[]>({ path: createActiveClassByIdPath(classId) });
  return rows[0] ?? null;
}

export async function listUserTimetableForSession(session: AuthSessionPayload): Promise<UserTimetableResponse | null> {
  const user = await requireActiveUser(session);
  if (!user) return null;

  const rows = await supabaseAdminRestFetch<UserTimetableEntryRow[]>({ path: createListUserTimetablePath(session.userId) });
  const entries = rows
    .filter((row) => {
      const classRow = Array.isArray(row.syllabus_class_entries) ? row.syllabus_class_entries[0] ?? null : row.syllabus_class_entries;
      return classRow ? canAccessTimetableClass(user, classRow) : false;
    })
    .map(mapUserTimetableEntryRow)
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    ok: true,
    ...buildUserTimetableResponse(entries),
  };
}

export async function addUserTimetableClassForSession(session: AuthSessionPayload, classId: string) {
  const user = await requireActiveUser(session);
  if (!user) return "unauthorized" as const;

  const classRow = await getActiveClass(classId);
  if (!classRow) return "not_found" as const;
  if (!canAccessTimetableClass(user, classRow)) return "not_found" as const;

  await supabaseAdminRestFetch<unknown>(createUpsertUserTimetableEntryRequest(session.userId, classId));
  return "added" as const;
}

export async function removeUserTimetableClassForSession(session: AuthSessionPayload, classId: string) {
  const user = await requireActiveUser(session);
  if (!user) return "unauthorized" as const;

  await supabaseAdminRestFetch<unknown>(createRemoveUserTimetableEntryRequest(session.userId, classId));
  return "removed" as const;
}
