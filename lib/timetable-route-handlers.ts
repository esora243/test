import type { AuthSessionPayload } from "./auth/types";
import type { UserTimetableResponse } from "./timetable-dto";

type ApiJsonResult = {
  body: unknown;
  status?: number;
};

type TimetableRouteDeps = {
  readSession: () => Promise<AuthSessionPayload | null>;
  listTimetable: (session: AuthSessionPayload) => Promise<UserTimetableResponse | null>;
  addClass: (session: AuthSessionPayload, classId: string) => Promise<"added" | "unauthorized" | "not_found">;
  removeClass: (session: AuthSessionPayload, classId: string) => Promise<"removed" | "unauthorized">;
};

function unauthorized(): ApiJsonResult {
  return { body: { ok: false, error: { code: "unauthorized", message: "Login is required" } }, status: 401 };
}

function notFound(): ApiJsonResult {
  return { body: { ok: false, error: { code: "not_found", message: "Class is not available" } }, status: 404 };
}

function invalidRequest(): ApiJsonResult {
  return { body: { ok: false, error: { code: "invalid_request", message: "classId is required" } }, status: 400 };
}

function readClassId(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const classId = (body as Record<string, unknown>).classId;
  return typeof classId === "string" && classId.trim() ? classId : null;
}

export async function getUserTimetableJson(deps: Pick<TimetableRouteDeps, "readSession" | "listTimetable">): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();

  const timetable = await deps.listTimetable(session);
  if (!timetable) return unauthorized();
  return { body: timetable };
}

export async function addUserTimetableClassJson(
  deps: Pick<TimetableRouteDeps, "readSession" | "addClass">,
  body: unknown,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();

  const classId = readClassId(body);
  if (!classId) return invalidRequest();

  const result = await deps.addClass(session, classId);
  if (result === "unauthorized") return unauthorized();
  if (result === "not_found") return notFound();
  return { body: { ok: true, added: true } };
}

export async function removeUserTimetableClassJson(
  deps: Pick<TimetableRouteDeps, "readSession" | "removeClass">,
  classId: string,
): Promise<ApiJsonResult> {
  const session = await deps.readSession();
  if (!session) return unauthorized();

  const result = await deps.removeClass(session, classId);
  if (result === "unauthorized") return unauthorized();
  return { body: { ok: true, removed: true } };
}
