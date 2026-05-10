import type { ClassMemoDto, ClassResourceDto, ClassResourceType, ClassTagDto, ClassTaskDto, ClassTaskStatus } from "./class-detail-dto";

export type ActiveUserRow = {
  id: string;
  university_id: string | null;
  deactivated_at: string | null;
};

export type ActiveClassAccessRow = {
  id: string;
  syllabus_pages: { university_id: string | null; is_active: boolean } | { university_id: string | null; is_active: boolean }[] | null;
};

export type ClassResourceRow = {
  id: string;
  resource_type: ClassResourceType;
  title: string | null;
  url: string;
  created_at: string;
  updated_at: string;
};

export type ClassTaskRow = {
  id: string;
  title: string;
  description: string | null;
  due_at: string | null;
  created_at: string;
  updated_at: string;
  user_class_task_statuses?: { status: ClassTaskStatus } | { status: ClassTaskStatus }[] | null;
};

export type ClassMemoRow = {
  body: string;
  updated_at: string;
};

export type ClassTagRow = {
  id: string;
  syllabus_class_entry_id: string;
  label: string;
  color: string | null;
  created_at: string;
  updated_at: string;
};

function firstRelation<T>(relation: T | T[] | null | undefined): T | null {
  if (!relation) return null;
  return Array.isArray(relation) ? relation[0] ?? null : relation;
}

export function createActiveUserWithUniversityPath(userId: string) {
  const params = new URLSearchParams({
    select: "id,university_id,deactivated_at",
    id: `eq.${userId}`,
    deactivated_at: "is.null",
    limit: "1",
  });
  return `users?${params.toString()}`;
}

export function createActiveClassAccessPath(classId: string) {
  const params = new URLSearchParams({
    select: "id,syllabus_pages!inner(university_id,is_active)",
    id: `eq.${classId}`,
    is_active: "eq.true",
    "syllabus_pages.is_active": "eq.true",
    limit: "1",
  });
  return `syllabus_class_entries?${params.toString()}`;
}

export function canAccessClass(user: ActiveUserRow, classRow: ActiveClassAccessRow) {
  const page = firstRelation(classRow.syllabus_pages);
  return Boolean(user.university_id && page?.university_id && user.university_id === page.university_id);
}

export function createListClassResourcesPath(classId: string) {
  const params = new URLSearchParams({
    select: "id,resource_type,title,url,created_at,updated_at",
    syllabus_class_entry_id: `eq.${classId}`,
    is_active: "eq.true",
    order: "created_at.asc",
  });
  return `syllabus_class_resources?${params.toString()}`;
}

export function createInsertClassResourceRequest(userId: string, classId: string, input: { type: ClassResourceType; title: string | null; url: string }) {
  return {
    path: "syllabus_class_resources",
    init: {
      method: "POST",
      headers: { "content-type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({
        syllabus_class_entry_id: classId,
        resource_type: input.type,
        title: input.title,
        url: input.url,
        created_by_user_id: userId,
        updated_by_user_id: userId,
      }),
    } satisfies RequestInit,
  };
}

export function createListClassTasksPath(classId: string, userId: string) {
  const params = new URLSearchParams({
    select: "id,title,description,due_at,created_at,updated_at,user_class_task_statuses(status)",
    syllabus_class_entry_id: `eq.${classId}`,
    is_active: "eq.true",
    "user_class_task_statuses.user_id": `eq.${userId}`,
    order: "due_at.asc.nullslast,created_at.asc",
  });
  return `syllabus_class_tasks?${params.toString()}`;
}

export function createInsertClassTaskRequest(userId: string, classId: string, input: { title: string; description: string | null; dueAt: string | null }) {
  return {
    path: "syllabus_class_tasks",
    init: {
      method: "POST",
      headers: { "content-type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({
        syllabus_class_entry_id: classId,
        title: input.title,
        description: input.description,
        due_at: input.dueAt,
        created_by_user_id: userId,
        updated_by_user_id: userId,
      }),
    } satisfies RequestInit,
  };
}

export function createReadClassMemoPath(userId: string, classId: string) {
  const params = new URLSearchParams({
    select: "body,updated_at",
    user_id: `eq.${userId}`,
    syllabus_class_entry_id: `eq.${classId}`,
    limit: "1",
  });
  return `user_class_memos?${params.toString()}`;
}

export function createUpsertClassMemoRequest(userId: string, classId: string, body: string) {
  return {
    path: "user_class_memos?on_conflict=user_id%2Csyllabus_class_entry_id",
    init: {
      method: "POST",
      headers: { "content-type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ user_id: userId, syllabus_class_entry_id: classId, body }),
    } satisfies RequestInit,
  };
}

export function createListClassTagsPath(userId: string, classId: string) {
  const params = new URLSearchParams({
    select: "id,syllabus_class_entry_id,label,color,created_at,updated_at",
    user_id: `eq.${userId}`,
    syllabus_class_entry_id: `eq.${classId}`,
    order: "label.asc",
  });
  return `user_class_tags?${params.toString()}`;
}

export function createUpsertClassTagsRequest(userId: string, classId: string, tags: Array<{ label: string; color: string | null }>) {
  return {
    path: "user_class_tags?on_conflict=user_id%2Csyllabus_class_entry_id%2Clabel",
    init: {
      method: "POST",
      headers: { "content-type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(tags.map((tag) => ({ user_id: userId, syllabus_class_entry_id: classId, label: tag.label, color: tag.color }))),
    } satisfies RequestInit,
  };
}

export function createUpsertTaskStatusRequest(userId: string, taskId: string, status: ClassTaskStatus, completedAt: string | null) {
  return {
    path: "user_class_task_statuses?on_conflict=user_id%2Csyllabus_class_task_id",
    init: {
      method: "POST",
      headers: { "content-type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ user_id: userId, syllabus_class_task_id: taskId, status, completed_at: completedAt }),
    } satisfies RequestInit,
  };
}

export function createActiveTaskClassAccessPath(taskId: string) {
  const params = new URLSearchParams({
    select: "id,syllabus_class_entries!inner(id,is_active,syllabus_pages!inner(university_id,is_active))",
    id: `eq.${taskId}`,
    is_active: "eq.true",
    "syllabus_class_entries.is_active": "eq.true",
    "syllabus_class_entries.syllabus_pages.is_active": "eq.true",
    limit: "1",
  });
  return `syllabus_class_tasks?${params.toString()}`;
}

export function mapResourceRow(row: ClassResourceRow): ClassResourceDto {
  return {
    id: row.id,
    type: row.resource_type,
    title: row.title,
    url: row.url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTaskRow(row: ClassTaskRow): ClassTaskDto {
  const status = firstRelation(row.user_class_task_statuses)?.status ?? null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    dueAt: row.due_at,
    status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapMemoRow(classId: string, row: ClassMemoRow | null): ClassMemoDto {
  return { classId, body: row?.body ?? "", updatedAt: row?.updated_at ?? null };
}

export function mapTagRow(row: ClassTagRow): ClassTagDto {
  return {
    id: row.id,
    classId: row.syllabus_class_entry_id,
    label: row.label,
    color: row.color,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
