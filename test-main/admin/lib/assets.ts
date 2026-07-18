import "server-only";

import type { PoolClient } from "pg";
import { dbQuery } from "./db/postgres";
import { DEMO_CONTENT_PUBLISHED_ID, demoAssets, isAdminDemoMode } from "./demo";

export type AssetContentType = "image/jpeg" | "image/png" | "image/webp";

export type AssetRow = {
  id: string;
  bucket: string;
  objectPath: string;
  publicUrl: string;
  contentType: AssetContentType;
  byteSize: number;
  checksum: string;
  uploadedByAdminId: string | null;
  uploadedByEmail: string | null;
  createdAt: string;
  deletedAt: string | null;
  purgedAt: string | null;
};

export type InsertAssetRowInput = {
  bucket: string;
  objectPath: string;
  publicUrl: string;
  contentType: string;
  byteSize: number;
  checksum: string;
  uploadedByAdminId: string;
};

export type AssetUsageRow = {
  publicUrl: string;
  resourceType: "contents";
  resourceId: string;
  resourceTitle: string;
  usageField: "hero_image_url" | "body_md";
  isActive: boolean;
  publishedAt: string | null;
};

type AssetDbRow = {
  id: string;
  bucket: string;
  object_path: string;
  public_url: string;
  content_type: AssetContentType;
  byte_size: string | number;
  checksum: string;
  uploaded_by_admin_id: string | null;
  uploaded_by_email: string | null;
  created_at: string;
  deleted_at: string | null;
  purged_at: string | null;
};

function toAssetRow(row: AssetDbRow): AssetRow {
  return {
    id: row.id,
    bucket: row.bucket,
    objectPath: row.object_path,
    publicUrl: row.public_url,
    contentType: row.content_type,
    byteSize: Number(row.byte_size),
    checksum: row.checksum,
    uploadedByAdminId: row.uploaded_by_admin_id,
    uploadedByEmail: row.uploaded_by_email,
    createdAt: row.created_at,
    deletedAt: row.deleted_at,
    purgedAt: row.purged_at,
  };
}

/** Inserts a new assets row inside the caller's dbTransaction. */
export async function insertAssetRow(client: PoolClient, input: InsertAssetRowInput): Promise<AssetRow> {
  const { rows } = await client.query<AssetDbRow>(
    `insert into assets (bucket, object_path, public_url, content_type, byte_size, checksum, uploaded_by_admin_id)
     values ($1, $2, $3, $4, $5, $6, $7)
     returning id, bucket, object_path, public_url, content_type, byte_size, checksum,
               uploaded_by_admin_id, null as uploaded_by_email, created_at, deleted_at, purged_at`,
    [
      input.bucket,
      input.objectPath,
      input.publicUrl,
      input.contentType,
      input.byteSize,
      input.checksum,
      input.uploadedByAdminId,
    ],
  );
  return toAssetRow(rows[0]);
}

/** Lists assets, most recent first, joined with the uploading admin's email. */
export async function listAssetRows(options: { includeDeleted?: boolean } = {}): Promise<AssetRow[]> {
  if (isAdminDemoMode()) return options.includeDeleted ? demoAssets : demoAssets.filter((asset) => !asset.deletedAt);

  const { includeDeleted = false } = options;
  const { rows } = await dbQuery<AssetDbRow>(
    `select a.id, a.bucket, a.object_path, a.public_url, a.content_type, a.byte_size, a.checksum,
            a.uploaded_by_admin_id, u.email as uploaded_by_email, a.created_at, a.deleted_at, a.purged_at
     from assets a
     left join admin_users u on u.id = a.uploaded_by_admin_id
     where $1 or a.deleted_at is null
     order by a.created_at desc`,
    [includeDeleted],
  );
  return rows.map(toAssetRow);
}

export async function getAssetRowById(id: string): Promise<AssetRow | null> {
  if (isAdminDemoMode()) return demoAssets.find((asset) => asset.id === id) ?? null;

  const { rows } = await dbQuery<AssetDbRow>(
    `select a.id, a.bucket, a.object_path, a.public_url, a.content_type, a.byte_size, a.checksum,
            a.uploaded_by_admin_id, u.email as uploaded_by_email, a.created_at, a.deleted_at, a.purged_at
     from assets a
     left join admin_users u on u.id = a.uploaded_by_admin_id
     where a.id = $1
     limit 1`,
    [id],
  );
  return rows[0] ? toAssetRow(rows[0]) : null;
}

/** Logical delete: sets deleted_at inside the caller's dbTransaction. Does not touch Cloud Storage. */
export async function softDeleteAsset(client: PoolClient, id: string, _actorAdminId: string): Promise<AssetRow> {
  const { rows } = await client.query<AssetDbRow>(
    `update assets set deleted_at = now()
     where id = $1 and deleted_at is null
     returning id, bucket, object_path, public_url, content_type, byte_size, checksum,
               uploaded_by_admin_id, null as uploaded_by_email, created_at, deleted_at, purged_at`,
    [id],
  );
  return toAssetRow(rows[0]);
}

/** Usage lookup for delete-blocking and the Assets list's usage column. */
export async function countContentReferencesToUrl(publicUrl: string): Promise<number> {
  if (isAdminDemoMode()) return demoAssets.some((asset) => asset.publicUrl === publicUrl) ? 1 : 0;

  const { rows } = await dbQuery<{ count: string }>(
    `
      with matches as (
        select c.id
        from contents c
        where c.hero_image_url = $1
        union
        select c.id
        from contents c
        where position($1 in coalesce(c.body_md, '')) > 0
      )
      select count(*) as count from matches
    `,
    [publicUrl],
  );
  return Number(rows[0]?.count ?? 0);
}

/**
 * Aggregated usage counts for many asset URLs at once, keyed by public_url.
 * Prefer this on the Assets list page over N per-row queries.
 */
export async function countContentReferencesForUrls(publicUrls: string[]): Promise<Map<string, number>> {
  if (isAdminDemoMode()) {
    return new Map(publicUrls.map((url) => [url, demoAssets.some((asset) => asset.publicUrl === url) ? 1 : 0]));
  }

  const usage = new Map<string, number>();
  if (publicUrls.length === 0) return usage;

  const { rows } = await dbQuery<{ public_url: string; count: string }>(
    `
      with target_urls as (
        select unnest($1::text[]) as public_url
      ),
      matches as (
        select target_urls.public_url, c.id
        from contents c
        join target_urls on c.hero_image_url = target_urls.public_url
        union
        select target_urls.public_url, c.id
        from contents c
        join target_urls on position(target_urls.public_url in coalesce(c.body_md, '')) > 0
      )
      select public_url, count(*) as count
      from matches
      group by public_url
    `,
    [publicUrls],
  );
  for (const row of rows) {
    usage.set(row.public_url, (usage.get(row.public_url) ?? 0) + Number(row.count));
  }
  return usage;
}

export async function listAssetUsageForUrls(publicUrls: string[]): Promise<Map<string, AssetUsageRow[]>> {
  const usage = new Map<string, AssetUsageRow[]>();
  if (publicUrls.length === 0) return usage;

  if (isAdminDemoMode()) {
    for (const asset of demoAssets) {
      if (!publicUrls.includes(asset.publicUrl)) continue;
      usage.set(asset.publicUrl, [
        {
          publicUrl: asset.publicUrl,
          resourceType: "contents",
          resourceId: DEMO_CONTENT_PUBLISHED_ID,
          resourceTitle: "Demo content hero",
          usageField: "hero_image_url",
          isActive: true,
          publishedAt: new Date().toISOString(),
        },
      ]);
    }
    return usage;
  }

  const { rows } = await dbQuery<{
    public_url: string;
    resource_id: string;
    resource_title: string;
    is_active: boolean;
    published_at: string | null;
    usage_field: "hero_image_url" | "body_md";
    updated_at: string;
  }>(
    `
      with target_urls as (
        select unnest($1::text[]) as public_url
      )
      select
        c.hero_image_url as public_url,
        c.id::text as resource_id,
        c.title as resource_title,
        c.is_active,
        c.published_at::text as published_at,
        'hero_image_url'::text as usage_field,
        c.updated_at::text as updated_at
      from contents c
      join target_urls on c.hero_image_url = target_urls.public_url
      union all
      select
        target_urls.public_url,
        c.id::text as resource_id,
        c.title as resource_title,
        c.is_active,
        c.published_at::text as published_at,
        'body_md'::text as usage_field,
        c.updated_at::text as updated_at
      from contents c
      join target_urls on position(target_urls.public_url in coalesce(c.body_md, '')) > 0
      order by updated_at desc, resource_id desc
    `,
    [publicUrls],
  );
  for (const row of rows) {
    const entries = usage.get(row.public_url) ?? [];
    entries.push({
      publicUrl: row.public_url,
      resourceType: "contents",
      resourceId: row.resource_id,
      resourceTitle: row.resource_title,
      usageField: row.usage_field,
      isActive: row.is_active,
      publishedAt: row.published_at,
    });
    usage.set(row.public_url, entries);
  }
  return usage;
}
