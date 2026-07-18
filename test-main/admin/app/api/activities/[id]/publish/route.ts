import { adminApiRoute } from "@/lib/api-route";
import { setActivityPublishState } from "@/lib/activities";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { dbTransaction } from "@/lib/db/postgres";
import { requireUuidParam } from "@/lib/query-params";
import { parseScheduledAt } from "@/lib/publishing";

function idFromUrl(request: Request): string {
  const id: string = requireUuidParam(new URL(request.url).pathname.split("/").at(-2), "Activity id");
  return id;
}

export const POST = adminApiRoute("owner", async (identity, request) => {
  const id = idFromUrl(request);
  const body = await request.json().catch(() => ({}));
  const scheduledAt = parseScheduledAt(body && typeof body === "object" ? (body as Record<string, unknown>).scheduledAt : undefined);
  const { after } = await dbTransaction((client) => setActivityPublishState(client, id, "publish", identity.adminId, scheduledAt));
  const result = await invalidatePublicCacheWithAuditFallback(identity.adminId, "activities", id, ["activities"]);
  return { activity: after, cacheWarning: !result.ok };
});
