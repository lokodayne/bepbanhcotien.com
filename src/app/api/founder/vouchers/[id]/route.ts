import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const PatchVoucherSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  isActive: z.boolean().optional(),
  expiresAt: z.string().optional(),
  maxTotalUses: z.number().int().min(1).nullable().optional(),
  minOrderVnd: z.number().int().min(0).optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id } = await context.params;
    const parsed = PatchVoucherSchema.parse(await req.json());

    const existing = await prisma.voucher.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) return jsonError("Không tìm thấy voucher.", 404, "NOT_FOUND");

    const updated = await prisma.voucher.update({
      where: { id },
      data: {
        ...(parsed.title !== undefined ? { title: parsed.title } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.expiresAt !== undefined ? { expiresAt: new Date(parsed.expiresAt) } : {}),
        ...(parsed.maxTotalUses !== undefined ? { maxTotalUses: parsed.maxTotalUses } : {}),
        ...(parsed.minOrderVnd !== undefined ? { minOrderVnd: parsed.minOrderVnd } : {}),
      },
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "VOUCHER_UPDATED",
      targetType: "Voucher",
      targetId: id,
      before: { isActive: existing.isActive, expiresAt: existing.expiresAt },
      after: parsed,
    });

    return jsonOk({ voucher: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id } = await context.params;

    await prisma.voucher.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "VOUCHER_SOFT_DELETED",
      targetType: "Voucher",
      targetId: id,
    });

    return jsonOk({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
