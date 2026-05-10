import "server-only";

import type { AuthSessionPayload } from "./auth/types";
import type { ClassTaskStatus } from "./class-detail-dto";
import {
  canAccessClass,
  createActiveClassAccessPath,
  createActiveTaskClassAccessPath,
  createActiveUserWithUniversityPath,
  createInsertClassResourceRequest,
  createInsertClassTaskRequest,
  createListClassResourcesPath,
  createListClassTagsPath,
  createListClassTasksPath,
  createReadClassMemoPath,
  createUpsertClassTagsRequest,
  createUpsertClassMemoRequest,
  createUpsertTaskStatusRequest,
  mapMemoRow,
  mapResourceRow,
  mapTagRow,
  mapTaskRow,
  type ActiveClassAccessRow,
  type ActiveUserRow,
  type ClassMemoRow,
  type ClassResourceRow,
  type ClassTagRow,
  type ClassTaskRow,
} from "./class-detail-requests";
import type { AddResourceInput, AddTaskInput, TagInput } from "./class-detail-route-handlers";
import { supabaseAdminRestFetch } from "./supabase/rest";

async function requireActiveUser(session: AuthSessionPayload) {
  const rows = await supabaseAdminRestFetch<ActiveUserRow[]>({ path: createActiveUserWithUniversityPath(session.userId) });
  return rows[0] ?? null;
}

async function requireClassAccess(session: AuthSessionPayload, classId: string) {
  const user = await requireActiveUser(session);
  if (!user) return null;
  const rows = await supabaseAdminRestFetch<ActiveClassAccessRow[]>({ path: createActiveClassAccessPath(classId) });
  const classRow = rows[0] ?? null;
  if (!classRow || !canAccessClass(user, classRow)) return null;
  return { user, classRow };
}

async function requireTaskAccess(session: AuthSessionPayload, taskId: string) {
  const user = await requireActiveUser(session);
  if (!user) return null;
  const rows = await supabaseAdminRestFetch<Array<{ syllabus_class_entries?: ActiveClassAccessRow | ActiveClassAccessRow[] | null }>>({
    path: createActiveTaskClassAccessPath(taskId),
  });
  const task = rows[0] ?? null;
  const classRow = Array.isArray(task?.syllabus_class_entries) ? task.syllabus_class_entries[0] ?? null : task?.syllabus_class_entries ?? null;
  if (!classRow || !canAccessClass(user, classRow)) return null;
  return { user };
}

export async function listClassResourcesForSession(session: AuthSessionPayload, classId: string) {
  const access = await requireClassAccess(session, classId);
  if (!access) return null;
  const rows = await supabaseAdminRestFetch<ClassResourceRow[]>({ path: createListClassResourcesPath(classId) });
  return rows.map(mapResourceRow);
}

export async function addClassResourceForSession(session: AuthSessionPayload, classId: string, input: AddResourceInput) {
  const access = await requireClassAccess(session, classId);
  if (!access) return "not_found" as const;
  await supabaseAdminRestFetch<unknown>(createInsertClassResourceRequest(session.userId, classId, input));
  return "created" as const;
}

export async function listClassTasksForSession(session: AuthSessionPayload, classId: string) {
  const access = await requireClassAccess(session, classId);
  if (!access) return null;
  const rows = await supabaseAdminRestFetch<ClassTaskRow[]>({ path: createListClassTasksPath(classId, session.userId) });
  return rows.map(mapTaskRow);
}

export async function addClassTaskForSession(session: AuthSessionPayload, classId: string, input: AddTaskInput) {
  const access = await requireClassAccess(session, classId);
  if (!access) return "not_found" as const;
  await supabaseAdminRestFetch<unknown>(createInsertClassTaskRequest(session.userId, classId, input));
  return "created" as const;
}

export async function getClassMemoForSession(session: AuthSessionPayload, classId: string) {
  const access = await requireClassAccess(session, classId);
  if (!access) return null;
  const rows = await supabaseAdminRestFetch<ClassMemoRow[]>({ path: createReadClassMemoPath(session.userId, classId) });
  return mapMemoRow(classId, rows[0] ?? null);
}

export async function putClassMemoForSession(session: AuthSessionPayload, classId: string, body: string) {
  const access = await requireClassAccess(session, classId);
  if (!access) return null;
  const rows = await supabaseAdminRestFetch<ClassMemoRow[]>(createUpsertClassMemoRequest(session.userId, classId, body));
  return mapMemoRow(classId, rows[0] ?? null);
}

export async function listClassTagsForSession(session: AuthSessionPayload, classId: string) {
  const access = await requireClassAccess(session, classId);
  if (!access) return null;
  const rows = await supabaseAdminRestFetch<ClassTagRow[]>({ path: createListClassTagsPath(session.userId, classId) });
  return rows.map(mapTagRow);
}

export async function upsertClassTagsForSession(session: AuthSessionPayload, classId: string, tags: TagInput[]) {
  const access = await requireClassAccess(session, classId);
  if (!access) return null;
  if (!tags.length) return listClassTagsForSession(session, classId);
  const rows = await supabaseAdminRestFetch<ClassTagRow[]>(createUpsertClassTagsRequest(session.userId, classId, tags));
  return rows.map(mapTagRow);
}

export async function putClassTaskStatusForSession(session: AuthSessionPayload, taskId: string, status: ClassTaskStatus) {
  const access = await requireTaskAccess(session, taskId);
  if (!access) return "not_found" as const;
  const completedAt = status === "submitted" ? new Date().toISOString() : null;
  await supabaseAdminRestFetch<unknown>(createUpsertTaskStatusRequest(session.userId, taskId, status, completedAt));
  return "updated" as const;
}
