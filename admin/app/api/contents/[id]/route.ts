import { adminApiRoute } from "@/lib/api-route";
import { assertContentSlugChangeAllowed } from "@/lib/content-workflow";
import { dbTransaction } from "@/lib/db/postgres";
import { getContentRowById, pickContentInputFields, updateContent } from "@/lib/contents";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { isPubliclyVisible } from "@/lib/publishing";
import { invalidatePublicCacheWithAuditFallback } from "@/lib/cache-invalidate";
import { requireUuidParam } from "@/lib/query-params";

export const GET = adminApiRoute("any", async (_identity, request) => {
  const id = requireUuidParam(new URL(request.url).pathname.split("/").pop(), "Content id");
  const row = await getContentRowById(id);
  if (!row) throw new NotFoundError("Content not found");
  return { content: row };
});

export const PATCH = adminApiRoute("any", async (identity, request) => {
  const id = requireUuidParam(new URL(request.url).pathname.split("/").pop(), "Content id");
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    throw new ValidationError("Request body must be a JSON object", "invalid_body");
  }
  const patch = pickContentInputFields(body);

  const { before, after } = await dbTransaction((client) =>
    updateContent(client, id, patch, identity.adminId, {
      assertBeforeUpdate: (current) => {
        const slugChanging = typeof patch.slug === "string" && patch.slug.trim() !== current.slug;
        if (slugChanging) {
          assertContentSlugChangeAllowed(identity, current, (body as Record<string, unknown>).confirmSlugChange);
        }
      },
    }),
  );

  const publicAffecting = isPubliclyVisible(before) || isPubliclyVisible(after);
  const result = publicAffecting
    ? await invalidatePublicCacheWithAuditFallback(identity.adminId, "contents", id, ["contents"])
    : { ok: true as const };

  return { content: after, cacheWarning: !result.ok };
});
