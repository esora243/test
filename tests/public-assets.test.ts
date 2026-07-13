import assert from "node:assert/strict";
import test from "node:test";
import { isAllowedPublicAssetContentType, normalizePublicAssetObjectPath } from "../lib/public-assets";

test("public asset paths are constrained to generated contents objects", () => {
  assert.equal(normalizePublicAssetObjectPath(["contents", "image.jpg"]), "contents/image.jpg");
  assert.equal(normalizePublicAssetObjectPath(["contents", "nested", "image.webp"]), "contents/nested/image.webp");

  assert.equal(normalizePublicAssetObjectPath([]), null);
  assert.equal(normalizePublicAssetObjectPath(["contents"]), null);
  assert.equal(normalizePublicAssetObjectPath(["jobs", "image.jpg"]), null);
  assert.equal(normalizePublicAssetObjectPath(["contents", "..", "secret.jpg"]), null);
  assert.equal(normalizePublicAssetObjectPath(["contents", "", "secret.jpg"]), null);
  assert.equal(normalizePublicAssetObjectPath(["contents", "bad\\path.jpg"]), null);
});

test("public asset responses only serve sanitized image content types", () => {
  assert.equal(isAllowedPublicAssetContentType("image/jpeg"), true);
  assert.equal(isAllowedPublicAssetContentType("image/png; charset=binary"), true);
  assert.equal(isAllowedPublicAssetContentType("IMAGE/WEBP"), true);

  assert.equal(isAllowedPublicAssetContentType(undefined), false);
  assert.equal(isAllowedPublicAssetContentType("image/svg+xml"), false);
  assert.equal(isAllowedPublicAssetContentType("text/html"), false);
  assert.equal(isAllowedPublicAssetContentType("application/octet-stream"), false);
});
