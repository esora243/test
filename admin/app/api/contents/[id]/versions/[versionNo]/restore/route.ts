import { adminApiRoute } from "@/lib/api-route";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { dbTransaction } from "@/lib/db/postgres";
import { restoreContentVersion } from "@/lib/contents";
import { ValidationError } from "@/lib/errors";
import { isPubliclyVisible } from "@/lib/publishing";
import { uuidParam } from "@/lib/query-params";

function pathParts(request: Request) {
  const segments = new URL(request.url).pathname.split("/");
  return {
    id: uuidParam(segments[segments.length - 4], "Content id"),
    versionNo: Number(segments[segments.length - 2]),
  };
}

export const POST = adminApiRoute("owner", async (identity, request) => {
  const { id, versionNo } = pathParts(request);
  if (!id) throw new ValidationError("Content id must be a valid UUID", "invalid_id");
  if (!Number.isInteger(versionNo) || versionNo < 1) throw new ValidationError("Invalid version number", "invalid_version");
  const { before, after } = await dbTransaction((client) => restoreContentVersion(client, id, versionNo, identity.adminId));
  const publicAffecting = isPubliclyVisible(before) || isPubliclyVisible(after);
  const result = publicAffecting
    ? await invalidatePublicCacheWithAuditFallback(identity.adminId, "contents", id, ["contents"])
    : { ok: true as const };
  return { content: after, cacheWarning: !result.ok };
});
