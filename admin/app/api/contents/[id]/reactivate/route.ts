import { adminApiRoute } from "@/lib/api-route";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { reactivateContent } from "@/lib/content-workflow";
import { getContentRowById, setActive } from "@/lib/contents";
import { dbTransaction } from "@/lib/db/postgres";
import { requireUuidParam } from "@/lib/query-params";

function contentIdFromRequest(request: Request): string {
  const segments = new URL(request.url).pathname.split("/");
  return requireUuidParam(segments[segments.length - 2], "Content id");
}

export const POST = adminApiRoute("owner", async (identity, request) => {
  const id = contentIdFromRequest(request);
  return reactivateContent(identity, id, {
    getContentRowById,
    setActive: (contentId, isActive, actorAdminId) =>
      dbTransaction((client) => setActive(client, contentId, isActive, actorAdminId)),
    invalidatePublicCache: invalidatePublicCacheWithAuditFallback,
  });
});
