import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { saveValidatedUpload } from "@/lib/security/upload";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id } = await context.params;

    const product = await prisma.product.findUnique({ where: { id }, include: { images: true } });
    if (!product) return jsonError("Không tìm thấy sản phẩm.", 404, "NOT_FOUND");

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return jsonError("Vui lòng chọn tệp ảnh hợp lệ.", 400, "MISSING_FILE");
    }
    const licenseInfo = String(form.get("licenseInfo") || "Founder uploaded").slice(0, 200);
    const sourceUrl = form.get("sourceUrl") ? String(form.get("sourceUrl")).slice(0, 500) : null;
    const approveImmediately = form.get("approve") !== "false";

    const saved = await saveValidatedUpload({
      file,
      subDir: `products/${product.slug}`,
      maxWidth: 1000,
      createThumb: true,
    });

    const isPrimary = product.images.length === 0 || form.get("isPrimary") === "true";

    const image = await prisma.$transaction(async (tx) => {
      if (isPrimary) {
        await tx.productImage.updateMany({
          where: { productId: product.id },
          data: { isPrimary: false },
        });
      }

      const created = await tx.productImage.create({
        data: {
          productId: product.id,
          url: saved.url,
          webpUrl: saved.webpUrl,
          avifUrl: saved.avifUrl,
          thumbUrl: saved.thumbUrl,
          sourceUrl,
          licenseInfo,
          altText: product.name,
          status: approveImmediately ? "APPROVED" : "PENDING_REVIEW",
          isPrimary,
          sortOrder: product.images.length,
        },
      });

      await tx.productImageVersion.create({
        data: {
          productId: product.id,
          imageId: created.id,
          url: saved.url,
          webpUrl: saved.webpUrl,
          avifUrl: saved.avifUrl,
          thumbUrl: saved.thumbUrl,
          note: "Tải ảnh mới lên",
          changedByEmail: session.user.email,
        },
      });

      if (approveImmediately) {
        await tx.product.update({
          where: { id: product.id },
          data: { imageStatus: "APPROVED" },
        });
      }

      return created;
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "PRODUCT_IMAGE_UPLOADED",
      targetType: "ProductImage",
      targetId: image.id,
      afterJson: { productSlug: product.slug, status: image.status },
    });

    return jsonOk({ image }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
