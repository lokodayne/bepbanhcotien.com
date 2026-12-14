import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const UpdateProductSchema = z.object({
  priceVnd: z.number().int().min(1000).max(50_000_000).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  isVisible: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  stock: z.number().int().min(0).max(10000).optional(),
  trackInventory: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id } = await context.params;
    const parsed = UpdateProductSchema.parse(await req.json());

    const existing = await prisma.product.findUnique({
      where: { id },
      include: { inventory: true },
    });
    if (!existing) return jsonError("Không tìm thấy sản phẩm.", 404, "NOT_FOUND");

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.product.update({
        where: { id },
        data: {
          ...(parsed.priceVnd !== undefined ? { priceVnd: parsed.priceVnd } : {}),
          ...(parsed.description !== undefined ? { description: parsed.description } : {}),
          ...(parsed.isVisible !== undefined ? { isVisible: parsed.isVisible } : {}),
          ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        },
      });

      if (parsed.stock !== undefined || parsed.trackInventory !== undefined) {
        await tx.inventory.upsert({
          where: { productId: id },
          create: {
            productId: id,
            stock: parsed.stock ?? 0,
            trackInventory: parsed.trackInventory ?? true,
          },
          update: {
            ...(parsed.stock !== undefined ? { stock: parsed.stock } : {}),
            ...(parsed.trackInventory !== undefined ? { trackInventory: parsed.trackInventory } : {}),
          },
        });
      }
      return p;
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "PRODUCT_UPDATED",
      targetType: "Product",
      targetId: id,
      before: { priceVnd: existing.priceVnd, isVisible: existing.isVisible, stock: existing.inventory?.stock },
      after: parsed,
    });

    return jsonOk({ product: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
