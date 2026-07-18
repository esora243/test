import { adminApiRoute } from "@/lib/api-route";
import { pickActivityInputFields, updateActivity } from "@/lib/activities";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { dbTransaction } from "@/lib/db/postgres";
import { ValidationError } from "@/lib/errors";
import { isPubliclyVisible } from "@/lib/publishing";
import { requireUuidParam } from "@/lib/query-params";

function idFromUrl(request: Request): string {
  return requireUuidParam(new URL(request.url).pathname.split("/").at(-1), "Activity id");
}

export const PATCH = adminApiRoute("owner", async (identity, request) => {
  const id = idFromUrl(request);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") throw new ValidationError("Request body must be a JSON object", "invalid_body");
  const { before, after } = await dbTransaction((client) => updateActivity(client, id, pickActivityInputFields(body as Record<string, unknown>), identity.adminId));
  const publicAffecting = isPubliclyVisible(before) || isPubliclyVisible(after);
  const result = publicAffecting
    ? await invalidatePublicCacheWithAuditFallback(identity.adminId, "activities", id, ["activities"])
    : { ok: true as const };
  return { activity: after, cacheWarning: !result.ok };
});
