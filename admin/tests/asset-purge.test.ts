import assert from "node:assert/strict";
import test from "node:test";
import type { PoolClient } from "pg";
import { purgeDeletedAsset } from "../lib/asset-purge";
import type { AssetRow } from "../lib/assets";
import { ConflictError } from "../lib/errors";

function assetRow(): AssetRow {
  return {
    id: "asset-1",
    bucket: "hugmeid-public-assets-staging",
    objectPath: "contents/example.webp",
    publicUrl: "https://app.hugmeid.com/api/assets/public/contents/example.webp",
    contentType: "image/webp",
    byteSize: 1234,
    checksum: "abc123",
    uploadedByAdminId: "admin-1",
    uploadedByEmail: "owner@example.com",
    createdAt: "2026-07-08T00:00:00.000Z",
    deletedAt: "2026-07-08T01:00:00.000Z",
    purgedAt: null,
  };
}

type RecordedQuery = { text: string; values: unknown[] };

function createTransactionStub(options?: { updateReturnsRow?: boolean }) {
  const queries: RecordedQuery[] = [];
  const client = {
    async query(text: string, values: unknown[]) {
      queries.push({ text, values });
      if (options?.updateReturnsRow === false) return { rows: [] };
      return { rows: [{ id: "asset-1", purged_at: "2026-07-08T02:00:00.000Z" }] };
    },
  } as unknown as PoolClient;

  return {
    client,
    queries,
  };
}

test("purgeDeletedAsset writes the success audit only after Cloud Storage deletion succeeds", async () => {
  const events: string[] = [];
  const tx = createTransactionStub();

  const result = await purgeDeletedAsset({
    actorAdminId: "admin-1",
    asset: assetRow(),
    activeReferenceCount: 0,
    deleteStoredObject: async () => {
      events.push("storage.delete");
    },
    dbTransaction: async (fn) => {
      events.push("db.begin");
      const value = await fn(tx.client);
      events.push("db.commit");
      return value;
    },
    writeAuditLog: async (_client, entry) => {
      events.push(`audit.${entry.action}`);
    },
  });

  assert.equal(tx.queries.length, 1);
  assert.match(tx.queries[0]?.text ?? "", /update assets\s+set purged_at = now\(\)/);
  assert.deepEqual(tx.queries[0]?.values, ["asset-1"]);
  assert.deepEqual(events, ["storage.delete", "db.begin", "audit.asset.purge", "db.commit"]);
  assert.deepEqual(result, { id: "asset-1", purged: true });
});

test("purgeDeletedAsset does not write the success audit when Cloud Storage deletion fails", async () => {
  const events: string[] = [];
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    await assert.rejects(
      () =>
        purgeDeletedAsset({
          actorAdminId: "admin-1",
          asset: assetRow(),
          activeReferenceCount: 0,
          deleteStoredObject: async () => {
            events.push("storage.delete");
            throw new Error("boom");
          },
          dbTransaction: async () => {
            events.push("db.begin");
            throw new Error("should not run");
          },
          writeAuditLog: async () => {
            events.push("audit.asset.purge");
          },
        }),
      (error) => error instanceof ConflictError && error.code === "purge_storage_delete_failed",
    );
  } finally {
    console.error = originalConsoleError;
  }

  assert.deepEqual(events, ["storage.delete"]);
});

test("purgeDeletedAsset refuses to purge assets that still have active usage", async () => {
  const events: string[] = [];
  const tx = createTransactionStub();

  await assert.rejects(
    () =>
      purgeDeletedAsset({
        actorAdminId: "admin-1",
        asset: assetRow(),
        activeReferenceCount: 2,
        deleteStoredObject: async () => {
          events.push("storage.delete");
        },
        dbTransaction: async () => {
          events.push("db.begin");
          throw new Error("should not run");
        },
        writeAuditLog: async () => {
          events.push("audit.asset.purge");
        },
      }),
    (error) => error instanceof ConflictError && error.code === "asset_referenced",
  );

  assert.deepEqual(events, []);
  assert.equal(tx.queries.length, 0);
});

test("purgeDeletedAsset is idempotent once an asset is already purged", async () => {
  const events: string[] = [];
  const tx = createTransactionStub();

  const result = await purgeDeletedAsset({
    actorAdminId: "admin-1",
    asset: { ...assetRow(), purgedAt: "2026-07-08T02:00:00.000Z" },
    activeReferenceCount: 0,
    deleteStoredObject: async () => {
      events.push("storage.delete");
    },
    dbTransaction: async () => {
      events.push("db.begin");
      throw new Error("should not run");
    },
    writeAuditLog: async () => {
      events.push("audit.asset.purge");
    },
  });

  assert.deepEqual(events, []);
  assert.equal(tx.queries.length, 0);
  assert.deepEqual(result, { id: "asset-1", purged: true });
});

test("purgeDeletedAsset skips audit when the purge update races and affects no rows", async () => {
  const events: string[] = [];
  const tx = createTransactionStub({ updateReturnsRow: false });

  const result = await purgeDeletedAsset({
    actorAdminId: "admin-1",
    asset: assetRow(),
    activeReferenceCount: 0,
    deleteStoredObject: async () => {
      events.push("storage.delete");
    },
    dbTransaction: async (fn) => {
      events.push("db.begin");
      const value = await fn(tx.client);
      events.push("db.commit");
      return value;
    },
    writeAuditLog: async () => {
      events.push("audit.asset.purge");
    },
  });

  assert.equal(tx.queries.length, 1);
  assert.deepEqual(events, ["storage.delete", "db.begin", "db.commit"]);
  assert.deepEqual(result, { id: "asset-1", purged: true });
});
