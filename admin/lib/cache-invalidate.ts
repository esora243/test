import "server-only";

import { dbQuery } from "./db/postgres";

// Cache invalidation crosses a Cloud Run service boundary (admin -> public
// app), so it cannot call Next.js revalidateTag() in-process. Instead it
// calls a protected endpoint on the public app. Per docs/admin-management-app-spec.md
// "Cache Boundary": the mutation may still commit on failure, but the
// failure must be visible to the admin user and retryable — surfaced here by
// logging an admin_audit_logs "cache_invalidation_failed" row that owners can
// see in the Audit Logs screen and retry from the Dashboard.

export type CacheInvalidationResult = { ok: true } | { ok: false; error: string };

export async function invalidatePublicCache(tags: string[]): Promise<CacheInvalidationResult> {
  const url = process.env.PUBLIC_APP_REVALIDATE_URL?.trim();
  const secret = process.env.REVALIDATE_ADMIN_SECRET?.trim();
  if (!url || !secret) return { ok: false, error: "not_configured" };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-admin-revalidate-secret": secret },
      body: JSON.stringify({ tags }),
    });
    if (!response.ok) return { ok: false, error: `http_${response.status}` };
    return { ok: true };
  } catch {
    return { ok: false, error: "network_error" };
  }
}

/**
 * Invalidates the given tags and, on failure, records a retryable audit
 * event instead of silently dropping the failure. Never throws — cache
 * invalidation failure must not block the mutation that already committed.
 */
export async function invalidatePublicCacheWithAuditFallback(
  actorAdminId: string,
  resourceType: string,
  resourceId: string,
  tags: string[],
): Promise<CacheInvalidationResult> {
  const result = await invalidatePublicCache(tags);
  if (!result.ok) {
    await dbQuery(
      `insert into admin_audit_logs (actor_admin_id, action, resource_type, resource_id, metadata)
       values ($1, 'cache_invalidation_failed', $2, $3, $4)`,
      [actorAdminId, resourceType, resourceId, JSON.stringify({ tags, error: result.error })],
    );
  }
  return result;
}

type PendingRetry = { id: string; resourceType: string; resourceId: string; tags: string[] };

/** Owner-triggered retry sweep: re-attempts invalidation for the most recent unresolved failures. */
export async function listPendingCacheInvalidationRetries(limit = 20): Promise<PendingRetry[]> {
  const { rows } = await dbQuery<{ id: string; resource_type: string; resource_id: string; metadata: { tags?: string[] } }>(
    `select id::text, resource_type, resource_id, metadata
     from admin_audit_logs
     where action = 'cache_invalidation_failed'
       and created_at > now() - interval '7 days'
       and not exists (
         select 1 from admin_audit_logs later
         where later.action = 'cache_invalidation_retry_succeeded'
           and later.resource_type = admin_audit_logs.resource_type
           and later.resource_id = admin_audit_logs.resource_id
           and later.created_at > admin_audit_logs.created_at
       )
     order by created_at desc
     limit $1`,
    [limit],
  );
  return rows.map((row) => ({
    id: row.id,
    resourceType: row.resource_type,
    resourceId: row.resource_id,
    tags: Array.isArray(row.metadata?.tags) ? row.metadata.tags : [],
  }));
}

export async function retryCacheInvalidation(actorAdminId: string, retry: PendingRetry): Promise<CacheInvalidationResult> {
  const result = await invalidatePublicCache(retry.tags);
  await dbQuery(
    `insert into admin_audit_logs (actor_admin_id, action, resource_type, resource_id, metadata)
     values ($1, $2, $3, $4, $5)`,
    [
      actorAdminId,
      result.ok ? "cache_invalidation_retry_succeeded" : "cache_invalidation_retry_failed",
      retry.resourceType,
      retry.resourceId,
      JSON.stringify({ tags: retry.tags, error: result.ok ? undefined : result.error }),
    ],
  );
  return result;
}
