import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const RestoreSchema = z.object({ versionId: z.string().min(1) });

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id, imageId } = await context.params;
    const { versionId } = RestoreSchema.parse(await req.json());

    const version = await prisma.productImageVersion.findFirst({
      where: { id: versionId, productId: id },
    });
    if (!version) return jsonError("Không tìm thấy phiên bản ảnh cũ.", 404, "VERSION_NOT_FOUND");

    const updated = await prisma.$transaction(async (tx) => {
      const img = await tx.productImage.update({
        where: { id: imageId },
        data: {
          url: version.url,
          webpUrl: version.webpUrl,
          avifUrl: version.avifUrl,
          thumbUrl: version.thumbUrl,
          status: "APPROVED",
        },
      });
      await tx.productImageVersion.create({
        data: {
          productId: id,
          imageId,
          url: version.url,
          webpUrl: version.webpUrl,
          avifUrl: version.avifUrl,
          thumbUrl: version.thumbUrl,
          note: `Khôi phục từ phiên bản ${version.id}`,
          changedByEmail: session.user.email,
        },
      });
      await tx.product.update({
        where: { id },
        data: { imageStatus: "APPROVED" },
      });
      return img;
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "PRODUCT_IMAGE_RESTORED",
      targetType: "ProductImage",
      targetId: imageId,
      afterJson: { restoredFromVersionId: versionId },
    });

    return jsonOk({ image: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
