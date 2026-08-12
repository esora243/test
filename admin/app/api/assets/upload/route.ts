import { adminApiRoute } from "@/lib/api-route";
import { dbTransaction } from "@/lib/db/postgres";
import { writeAuditLog } from "@/lib/audit";
import { insertAssetRow, insertAssetVariants, type AssetRow } from "@/lib/assets";
import { deleteStoredObjects, uploadPublicContentImage, verifyPublicUrlReadable } from "@/lib/gcs";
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

  let asset: AssetRow;
  try {
    asset = await dbTransaction(async (client) => {
      const inserted = await insertAssetRow(client, {
        bucket: uploaded.source.bucket,
        objectPath: uploaded.source.objectPath,
        publicUrl: uploaded.source.publicUrl,
        contentType: uploaded.source.contentType,
        byteSize: uploaded.source.byteSize,
        checksum: uploaded.source.checksum,
        uploadedByAdminId: identity.adminId,
      });
      const variants = await insertAssetVariants(client, inserted.id, uploaded.variants);
      const completeAsset = { ...inserted, variants };

      await writeAuditLog(client, {
        actorAdminId: identity.adminId,
        action: "asset.upload",
        resourceType: "assets",
        resourceId: inserted.id,
        afterSnapshot: completeAsset,
      });

      return completeAsset;
    });
  } catch (error) {
    await deleteStoredObjects([uploaded.source, ...uploaded.variants]).catch((cleanupError) => {
      console.error("failed to clean up orphaned uploaded asset family", cleanupError);
    });
    throw error;
  }

  // Eventual-consistency propagation delay on the public URL must not fail
  // the upload itself — only flag it so the caller can re-verify later.
  const readable = await verifyPublicUrlReadable(uploaded.delivery.publicUrl);

  return {
    id: asset.id,
    publicUrl: uploaded.delivery.publicUrl,
    contentType: uploaded.delivery.contentType,
    byteSize: uploaded.delivery.byteSize,
    variants: asset.variants.map((variant) => ({
      publicUrl: variant.publicUrl,
      contentType: variant.contentType,
      width: variant.width,
      height: variant.height,
    })),
    ...(readable ? {} : { warning: "public_url_not_yet_readable" }),
  };
});
