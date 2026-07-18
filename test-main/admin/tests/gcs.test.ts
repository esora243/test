import assert from "node:assert/strict";
import test from "node:test";
import { isNotFoundStorageError } from "../lib/gcs";

test("isNotFoundStorageError recognizes the storage 404 shapes we need to treat as idempotent", () => {
  assert.equal(isNotFoundStorageError({ code: 404 }), true);
  assert.equal(isNotFoundStorageError({ statusCode: 404 }), true);
  assert.equal(isNotFoundStorageError({ code: 500 }), false);
  assert.equal(isNotFoundStorageError(new Error("boom")), false);
});
