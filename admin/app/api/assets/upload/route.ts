import { adminApiRoute } from "@/lib/api-route";
import { dbTransaction } from "@/lib/db/postgres";
import { writeAuditLog } from "@/lib/audit";
import { insertAssetRow } from "@/lib/assets";
import { deleteStoredObject, uploadPublicContentImage, verifyPublicUrlReadable } from "@/lib/gcs";
import { ValidationError } from "@/lib/errors";

// Both owners and editors may upload (editors upload for Contents; only
// owners delete), per docs/admin-management-app-spec.md "Permissions".
export const POST = adminApiRoute("any", async (identity, request) => {
  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || typeof file === "string" || typeof (file as File).arrayBuffer !== "function") {
    throw new ValidationError("A file field with an image upload is required", "file_missing");
  }

  const buffer = Buffer.from(await (file as File).arrayBuffer());
  const uploaded = await uploadPublicContentImage(buffer);

  const asset = await dbTransaction(async (client) => {
    try {
      const inserted = await insertAssetRow(client, {
        bucket: uploaded.bucket,
        objectPath: uploaded.objectPath,
        publicUrl: uploaded.publicUrl,
        contentType: uploaded.contentType,
        byteSize: uploaded.byteSize,
        checksum: uploaded.checksum,
        uploadedByAdminId: identity.adminId,
      });

      await writeAuditLog(client, {
        actorAdminId: identity.adminId,
        action: "asset.upload",
        resourceType: "assets",
        resourceId: inserted.id,
        afterSnapshot: inserted,
      });

      return inserted;
    } catch (error) {
      await deleteStoredObject(uploaded.bucket, uploaded.objectPath).catch((cleanupError) => {
        console.error("failed to clean up orphaned uploaded asset", cleanupError);
      });
      throw error;
    }
  });

  // Eventual-consistency propagation delay on the public URL must not fail
  // the upload itself — only flag it so the caller can re-verify later.
  const readable = await verifyPublicUrlReadable(asset.publicUrl);

  return {
    id: asset.id,
    publicUrl: asset.publicUrl,
    contentType: asset.contentType,
    byteSize: asset.byteSize,
    ...(readable ? {} : { warning: "public_url_not_yet_readable" }),
  };
});
