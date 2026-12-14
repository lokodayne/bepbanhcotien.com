import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

const UpdateAddressSchema = z.object({
  recipientName: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(8).max(20).optional(),
  province: z.string().trim().min(2).max(80).optional(),
  ward: z.string().trim().min(2).max(100).optional(),
  streetAddress: z.string().trim().min(4).max(200).optional(),
  note: z.string().trim().max(300).nullable().optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { id } = await context.params;
    const parsed = UpdateAddressSchema.parse(await req.json());

    const existing = await prisma.address.findFirst({
      where: { id, userId: session.userId, deletedAt: null },
    });
    if (!existing) return jsonError("Không tìm thấy địa chỉ.", 404, "NOT_FOUND");

    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.isDefault) {
        await tx.address.updateMany({
          where: { userId: session.userId, deletedAt: null },
          data: { isDefault: false },
        });
      }
      return tx.address.update({
        where: { id },
        data: parsed,
      });
    });

    return jsonOk({ address: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { id } = await context.params;

    const existing = await prisma.address.findFirst({
      where: { id, userId: session.userId, deletedAt: null },
    });
    if (!existing) return jsonError("Không tìm thấy địa chỉ.", 404, "NOT_FOUND");

    await prisma.address.update({
      where: { id },
      data: { deletedAt: new Date(), isDefault: false },
    });

    return jsonOk({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
