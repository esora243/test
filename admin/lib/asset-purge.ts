import type { PoolClient } from "pg";
import type { AssetRow } from "./assets";
import type { AuditLogEntry } from "./audit";
import { ConflictError } from "./errors";

type TransactionRunner = <T>(fn: (client: PoolClient) => Promise<T>) => Promise<T>;

type PurgeDeletedAssetInput = {
  actorAdminId: string;
  asset: AssetRow;
  activeReferenceCount: number;
  deleteStoredObject: (bucketName: string, objectPath: string) => Promise<void>;
  dbTransaction: TransactionRunner;
  writeAuditLog: (client: PoolClient, entry: AuditLogEntry) => Promise<void>;
};

export async function purgeDeletedAsset({
  actorAdminId,
  asset,
  activeReferenceCount,
  deleteStoredObject,
  dbTransaction,
  writeAuditLog,
}: PurgeDeletedAssetInput): Promise<{ id: string; purged: true }> {
  if (asset.purgedAt) {
    return { id: asset.id, purged: true };
  }
  if (activeReferenceCount > 0) {
    throw new ConflictError(
      "Cannot purge: this asset is still referenced by Contents. Remove the references first.",
      "asset_referenced",
    );
  }

  try {
    await deleteStoredObject(asset.bucket, asset.objectPath);
  } catch (error) {
    console.error("asset purge storage deletion failed", {
      assetId: asset.id,
      bucket: asset.bucket,
      objectPath: asset.objectPath,
      error,
    });
    throw new ConflictError(
      "Asset was left soft-deleted because Cloud Storage deletion failed. Retry purge after fixing storage access.",
      "purge_storage_delete_failed",
    );
  }

  await dbTransaction(async (client) => {
    const { rows } = await client.query<{ id: string; purged_at: string | null }>(
      `update assets
       set purged_at = now()
       where id = $1 and deleted_at is not null and purged_at is null
       returning id, purged_at`,
      [asset.id],
    );
    if (!rows[0]) return;
    await writeAuditLog(client, {
      actorAdminId,
      action: "asset.purge",
      resourceType: "assets",
      resourceId: asset.id,
      metadata: { bucket: asset.bucket, objectPath: asset.objectPath },
    });
  });

  return { id: asset.id, purged: true };
}
