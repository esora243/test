import { adminApiRoute } from "@/lib/api-route";
import { dbTransaction } from "@/lib/db/postgres";
import { getContentRowById, setPublishedAt } from "@/lib/contents";
import { NotFoundError } from "@/lib/errors";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { requireUuidParam } from "@/lib/query-params";

function contentIdFromRequest(request: Request): string {
  const segments = new URL(request.url).pathname.split("/");
  return requireUuidParam(segments[segments.length - 2], "Content id");
}

export const POST = adminApiRoute("any", async (identity, request) => {
  const id = contentIdFromRequest(request);
  const current = await getContentRowById(id);
  if (!current) throw new NotFoundError("Content not found");

  const { after } = await dbTransaction((client) => setPublishedAt(client, id, null, identity.adminId));

  const result = await invalidatePublicCacheWithAuditFallback(identity.adminId, "contents", id, ["contents"]);

  return { content: after, cacheWarning: !result.ok };
});
