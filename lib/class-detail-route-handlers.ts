import type { AuthSessionPayload } from "./auth/types";
import type { ClassMemoDto, ClassResourceDto, ClassResourceType, ClassTagDto, ClassTaskDto, ClassTaskStatus } from "./class-detail-dto";

type ApiJsonResult = {
  body: unknown;
  status?: number;
};

type ClassDetailRouteDeps = {
  readSession: () => Promise<AuthSessionPayload | null>;
  listResources: (session: AuthSessionPayload, classId: string) => Promise<ClassResourceDto[] | null>;
  addResource: (session: AuthSessionPayload, classId: string, input: AddResourceInput) => Promise<"created" | "unauthorized" | "not_found">;
  listTasks: (session: AuthSessionPayload, classId: string) => Promise<ClassTaskDto[] | null>;
  addTask: (session: AuthSessionPayload, classId: string, input: AddTaskInput) => Promise<"created" | "unauthorized" | "not_found">;
  getMemo: (session: AuthSessionPayload, classId: string) => Promise<ClassMemoDto | null>;
  putMemo: (session: AuthSessionPayload, classId: string, body: string) => Promise<ClassMemoDto | null>;
  listTags: (session: AuthSessionPayload, classId: string) => Promise<ClassTagDto[] | null>;
  upsertTags: (session: AuthSessionPayload, classId: string, tags: TagInput[]) => Promise<ClassTagDto[] | null>;
  putTaskStatus: (session: AuthSessionPayload, taskId: string, status: ClassTaskStatus) => Promise<"updated" | "unauthorized" | "not_found">;
};

export type AddResourceInput = {
  type: ClassResourceType;
  title: string | null;
  url: string;
};

export type AddTaskInput = {
  title: string;
  description: string | null;
  dueAt: string | null;
};

export type TagInput = {
  label: string;
  color: string | null;
};

function unauthorized(): ApiJsonResult {
  return { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 };
}

function notFound(): ApiJsonResult {
  return { body: { ok: false, error: { code: "not_found", message: "Class or task is not available" } }, status: 404 };
}

function invalidRequest(message: string): ApiJsonResult {
  return { body: { ok: false, error: { code: "invalid_request", message } }, status: 400 };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asTrimmedString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function nullableTrimmedString(value: unknown) {
  if (value === null || value === undefined) return null;
  const text = asTrimmedString(value);
  return text ? text : null;
}

function parseHttpUrl(value: unknown) {
  const text = asTrimmedString(value);
  if (!text) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function parseIsoDate(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") return undefined;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function parseResourceBody(body: unknown): AddResourceInput | ApiJsonResult {
  if (!isRecord(body)) return invalidRequest("Invalid JSON body");
  const type = body.type;
  if (type !== "zoom_url" && type !== "material_url" && type !== "other_url") return invalidRequest("Invalid resource type");
  const url = parseHttpUrl(body.url);
  if (!url) return invalidRequest("Valid http(s) url is required");
  return { type, title: nullableTrimmedString(body.title), url };
}

function parseTaskBody(body: unknown): AddTaskInput | ApiJsonResult {
  if (!isRecord(body)) return invalidRequest("Invalid JSON body");
  const title = asTrimmedString(body.title);
  if (!title) return invalidRequest("title is required");
  const dueAt = parseIsoDate(body.dueAt);
  if (dueAt === undefined) return invalidRequest("dueAt must be an ISO timestamp");
  return { title, description: nullableTrimmedString(body.description), dueAt };
}

function parseMemoBody(body: unknown): string | ApiJsonResult {
  if (!isRecord(body)) return invalidRequest("Invalid JSON body");
  if (typeof body.body !== "string") return invalidRequest("body is required");
  return body.body;
}

function parseTagsBody(body: unknown): TagInput[] | ApiJsonResult {
  if (!isRecord(body) || !Array.isArray(body.tags)) return invalidRequest("tags is required");
  const seen = new Set<string>();
  const tags: TagInput[] = [];
  for (const item of body.tags) {
    if (!isRecord(item)) return invalidRequest("Invalid tag");
    const label = asTrimmedString(item.label);
    if (!label || seen.has(label)) return invalidRequest("Tag labels must be non-empty and unique");
    seen.add(label);
    tags.push({ label, color: nullableTrimmedString(item.color) });
  }
  return tags;
}

function parseTaskStatusBody(body: unknown): ClassTaskStatus | ApiJsonResult {
  if (!isRecord(body)) return invalidRequest("Invalid JSON body");
  const status = body.status;
  if (status !== "todo" && status !== "submitted" && status !== "skipped") return invalidRequest("Invalid task status");
  return status;
}

export async function listClassResourcesJson(
  deps: Pick<ClassDetailRouteDeps, "readSession" | "listResources">,
  classId: string,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const items = await deps.listResources(session, classId);
  if (!items) return notFound();
  return { body: { ok: true, items } };
}

export async function addClassResourceJson(
  deps: Pick<ClassDetailRouteDeps, "readSession" | "addResource">,
  classId: string,
  body: unknown,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const input = parseResourceBody(body);
  if ("body" in input) return input;
  const result = await deps.addResource(session, classId, input);
  if (result === "unauthorized") return unauthorized();
  if (result === "not_found") return notFound();
  return { body: { ok: true, created: true } };
}

export async function listClassTasksJson(
  deps: Pick<ClassDetailRouteDeps, "readSession" | "listTasks">,
  classId: string,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const items = await deps.listTasks(session, classId);
  if (!items) return notFound();
  return { body: { ok: true, items } };
}

export async function addClassTaskJson(
  deps: Pick<ClassDetailRouteDeps, "readSession" | "addTask">,
  classId: string,
  body: unknown,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const input = parseTaskBody(body);
  if ("body" in input) return input;
  const result = await deps.addTask(session, classId, input);
  if (result === "unauthorized") return unauthorized();
  if (result === "not_found") return notFound();
  return { body: { ok: true, created: true } };
}

export async function getClassMemoJson(deps: Pick<ClassDetailRouteDeps, "readSession" | "getMemo">, classId: string): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const item = await deps.getMemo(session, classId);
  if (!item) return notFound();
  return { body: { ok: true, item } };
}

export async function putClassMemoJson(
  deps: Pick<ClassDetailRouteDeps, "readSession" | "putMemo">,
  classId: string,
  body: unknown,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const memoBody = parseMemoBody(body);
  if (typeof memoBody !== "string") return memoBody;
  const item = await deps.putMemo(session, classId, memoBody);
  if (!item) return notFound();
  return { body: { ok: true, item } };
}

export async function listClassTagsJson(deps: Pick<ClassDetailRouteDeps, "readSession" | "listTags">, classId: string): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const items = await deps.listTags(session, classId);
  if (!items) return notFound();
  return { body: { ok: true, items } };
}

export async function upsertClassTagsJson(
  deps: Pick<ClassDetailRouteDeps, "readSession" | "upsertTags">,
  classId: string,
  body: unknown,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const tags = parseTagsBody(body);
  if ("body" in tags) return tags;
  const items = await deps.upsertTags(session, classId, tags);
  if (!items) return notFound();
  return { body: { ok: true, items } };
}

export async function putClassTaskStatusJson(
  deps: Pick<ClassDetailRouteDeps, "readSession" | "putTaskStatus">,
  taskId: string,
  body: unknown,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();
  const status = parseTaskStatusBody(body);
  if (typeof status !== "string") return status;
  const result = await deps.putTaskStatus(session, taskId, status);
  if (result === "unauthorized") return unauthorized();
  if (result === "not_found") return notFound();
  return { body: { ok: true, status } };
}
