import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { Storage } from "@google-cloud/storage";
import sharp from "sharp";
import { publicAssetUrlFor, requiredEnv } from "./asset-public-url";
import { ValidationError } from "./errors";

// Image upload per docs/admin-management-app-spec.md "Image Upload":
// server-generated non-guessable object paths that are never overwritten,
// content-sniffed/decoded validation (not trusted browser MIME type), and
// metadata stripped by re-encoding before public delivery.

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const FORMAT_TO_CONTENT_TYPE: Record<string, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const CONTENT_TYPE_TO_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type UploadedImage = {
  bucket: string;
  objectPath: string;
  publicUrl: string;
  contentType: string;
  byteSize: number;
  checksum: string;
};

const globalForStorage = globalThis as typeof globalThis & { hugmeidStorageClient?: Storage };

export function isNotFoundStorageError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { code, statusCode } = error as { code?: unknown; statusCode?: unknown };
  return code === 404 || statusCode === 404;
}

function getStorageClient(): Storage {
  if (!globalForStorage.hugmeidStorageClient) {
    globalForStorage.hugmeidStorageClient = new Storage();
  }
  return globalForStorage.hugmeidStorageClient;
}

export const publicUrlFor = publicAssetUrlFor;

/**
 * Validates and uploads a Contents hero image. Decodes and re-encodes the
 * image (dropping EXIF/metadata) rather than trusting the browser-declared
 * MIME type, and rejects anything that fails to decode as JPEG/PNG/WebP.
 */
export async function uploadPublicContentImage(buffer: Buffer): Promise<UploadedImage> {
  if (buffer.byteLength === 0) throw new ValidationError("Uploaded file is empty", "empty_file");
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new ValidationError("Image exceeds the 5 MB limit", "file_too_large");
  }

  const metadata = await sharp(buffer)
    .metadata()
    .catch(() => null);
  const detectedFormat = metadata?.format;
  const contentType = detectedFormat ? FORMAT_TO_CONTENT_TYPE[detectedFormat] : undefined;
  if (!detectedFormat || !contentType) {
    throw new ValidationError("File could not be decoded as a JPEG, PNG, or WebP image", "undecodable_image");
  }

  const reencodePipeline = sharp(buffer).rotate();
  const reencoded =
    detectedFormat === "jpeg"
      ? await reencodePipeline.jpeg({ quality: 90, mozjpeg: true }).toBuffer()
      : detectedFormat === "png"
        ? await reencodePipeline.png({ compressionLevel: 9 }).toBuffer()
        : await reencodePipeline.webp({ quality: 90 }).toBuffer();

  const extension = CONTENT_TYPE_TO_EXTENSION[contentType];
  const objectPath = `contents/${randomUUID()}.${extension}`;
  const bucketName = requiredEnv("GCS_PUBLIC_ASSET_BUCKET");
  const publicUrl = publicUrlFor(objectPath);

  const bucket = getStorageClient().bucket(bucketName);
  await bucket.file(objectPath).save(reencoded, {
    contentType,
    resumable: false,
    metadata: {
      // Object paths are server-generated and never overwritten, so the
      // response can be cached as immutable.
      cacheControl: "public, max-age=31536000, immutable",
    },
  });

  return {
    bucket: bucketName,
    objectPath,
    publicUrl,
    contentType,
    byteSize: reencoded.byteLength,
    checksum: createHash("sha256").update(reencoded).digest("hex"),
  };
}

/** Confirms the asset's public URL is actually readable before it is relied on by published content. */
export async function verifyPublicUrlReadable(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: "HEAD" });
    return response.ok;
  } catch {
    return false;
  }
}

/** Owner-only maintenance operation: permanently removes the object from Cloud Storage. */
export async function deleteStoredObject(bucketName: string, objectPath: string): Promise<void> {
  try {
    await getStorageClient().bucket(bucketName).file(objectPath).delete({ ignoreNotFound: true });
  } catch (error) {
    if (isNotFoundStorageError(error)) return;
    throw error;
  }
}
