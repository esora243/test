import { adminApiRoute } from "@/lib/api-route";
import { dbTransaction } from "@/lib/db/postgres";
import { assertPublishable, getContentRowById, setPublishedAt } from "@/lib/contents";
import { NotFoundError } from "@/lib/errors";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { requireUuidParam } from "@/lib/query-params";
import { parseScheduledAt } from "@/lib/publishing";

function contentIdFromRequest(request: Request): string {
  const segments = new URL(request.url).pathname.split("/");
  return requireUuidParam(segments[segments.length - 2], "Content id");
}

export const POST = adminApiRoute("any", async (identity, request) => {
  const id = contentIdFromRequest(request);
  const current = await getContentRowById(id);
  if (!current) throw new NotFoundError("Content not found");

  assertPublishable(current);
  const body = await request.json().catch(() => ({}));
  const scheduledAt = parseScheduledAt(body && typeof body === "object" ? (body as Record<string, unknown>).scheduledAt : undefined);

  const { before, after } = await dbTransaction((client) =>
    setPublishedAt(client, id, scheduledAt, identity.adminId),
  );

  const result = await invalidatePublicCacheWithAuditFallback(identity.adminId, "contents", id, ["contents"]);

  return { content: after, cacheWarning: !result.ok, alreadyPublished: before.published_at != null };
});
