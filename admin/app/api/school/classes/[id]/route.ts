import { adminApiRoute } from "@/lib/api-route";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { dbTransaction } from "@/lib/db/postgres";
import { pickSyllabusClassPatch, updateSyllabusClassEntry } from "@/lib/school";
import { ValidationError } from "@/lib/errors";
import { requireUuidParam } from "@/lib/query-params";

function idFromUrl(request: Request): string {
  return requireUuidParam(new URL(request.url).pathname.split("/").at(-1), "School class id");
}

export const PATCH = adminApiRoute("owner", async (identity, request) => {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") throw new ValidationError("Request body must be a JSON object", "invalid_body");
  const id = idFromUrl(request);
  const { after } = await dbTransaction((client) => updateSyllabusClassEntry(client, id, pickSyllabusClassPatch(body as Record<string, unknown>), identity.adminId));
  const result = await invalidatePublicCacheWithAuditFallback(identity.adminId, "syllabus_class_entries", id, ["timetable"]);
  return { classEntry: after, cacheWarning: !result.ok };
});
