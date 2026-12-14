import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const PatchImageSchema = z.object({
  status: z.enum(["PENDING_REVIEW", "APPROVED", "HIDDEN"]).optional(),
  isPrimary: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(100).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; imageId: string }> }
) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id, imageId } = await context.params;
    const parsed = PatchImageSchema.parse(await req.json());

    const img = await prisma.productImage.findFirst({ where: { id: imageId, productId: id } });
    if (!img) return jsonError("Không tìm thấy ảnh sản phẩm.", 404, "NOT_FOUND");

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.isPrimary) {
        await tx.productImage.updateMany({ where: { productId: id }, data: { isPrimary: false } });
      }
      const next = await tx.productImage.update({
        where: { id: imageId },
        data: parsed,
      });

      const approvedCount = await tx.productImage.count({
        where: { productId: id, status: "APPROVED" },
      });
      await tx.product.update({
        where: { id },
        data: { imageStatus: approvedCount > 0 ? "APPROVED" : "PENDING_REVIEW" },
      });

      return next;
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "PRODUCT_IMAGE_UPDATED",
      targetType: "ProductImage",
      targetId: imageId,
      before: { status: img.status, isPrimary: img.isPrimary, sortOrder: img.sortOrder },
      after: parsed,
    });

    return jsonOk({ image: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
