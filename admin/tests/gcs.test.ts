import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { buildResponsiveImageVariants, isNotFoundStorageError } from "../lib/gcs";

test("isNotFoundStorageError recognizes the storage 404 shapes we need to treat as idempotent", () => {
  assert.equal(isNotFoundStorageError({ code: 404 }), true);
  assert.equal(isNotFoundStorageError({ statusCode: 404 }), true);
  assert.equal(isNotFoundStorageError({ code: 500 }), false);
  assert.equal(isNotFoundStorageError(new Error("boom")), false);
});

test("responsive generation emits bounded WebP and AVIF renditions without upscaling", async () => {
  const source = await sharp({
    create: { width: 700, height: 350, channels: 3, background: "#336699" },
  }).png().toBuffer();
  const variants = await buildResponsiveImageVariants(source, 700);

  assert.deepEqual(
    variants.map((variant) => `${variant.width}:${variant.contentType}`),
    [
      "320:image/webp",
      "320:image/avif",
      "640:image/webp",
      "640:image/avif",
      "700:image/webp",
      "700:image/avif",
    ],
  );
  assert.ok(variants.every((variant) => variant.height > 0 && variant.byteSize > 0));
  assert.ok(variants.every((variant) => /^[0-9a-f]{64}$/.test(variant.checksum)));
});
