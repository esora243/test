import { adminApiRoute } from "@/lib/api-route";
import { retryCacheInvalidation } from "@/lib/cache-invalidate";
import { ValidationError } from "@/lib/errors";

// Owner-only per docs/admin-management-app-spec.md "Cache Boundary": retry
// jobs for failed invalidation must be visible to owners; the launch scope does not
// need a full queue UI for editors, so this endpoint is owner-only too.
export const POST = adminApiRoute("owner", async (identity, request) => {
  const body = (await request.json().catch(() => null)) as
    | { resourceType?: unknown; resourceId?: unknown; tags?: unknown }
    | null;

  const resourceType = typeof body?.resourceType === "string" ? body.resourceType : undefined;
  const resourceId = typeof body?.resourceId === "string" ? body.resourceId : undefined;
  const tags = Array.isArray(body?.tags) ? body.tags.filter((tag): tag is string => typeof tag === "string") : undefined;

  if (!resourceType || !resourceId || !tags) {
    throw new ValidationError("resourceType, resourceId, and tags are required");
  }

  const result = await retryCacheInvalidation(identity.adminId, { id: "", resourceType, resourceId, tags });
  return { ok: result.ok };
});
