import { adminApiRoute } from "@/lib/api-route";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { dbTransaction } from "@/lib/db/postgres";
import { setJobPublishState } from "@/lib/jobs";
import { requireUuidParam } from "@/lib/query-params";
import { parseScheduledAt } from "@/lib/publishing";

function idFromUrl(request: Request): string {
  const id: string = requireUuidParam(new URL(request.url).pathname.split("/").at(-2), "Job id");
  return id;
}

export const POST = adminApiRoute("owner", async (identity, request) => {
  const id = idFromUrl(request);
  const body = await request.json().catch(() => ({}));
  const scheduledAt = parseScheduledAt(body && typeof body === "object" ? (body as Record<string, unknown>).scheduledAt : undefined);
  const { after } = await dbTransaction((client) => setJobPublishState(client, id, "publish", identity.adminId, scheduledAt));
  const result = await invalidatePublicCacheWithAuditFallback(identity.adminId, "jobs", id, ["jobs"]);
  return { job: after, cacheWarning: !result.ok };
});
