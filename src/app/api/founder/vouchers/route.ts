import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const CreateVoucherSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(400).optional(),
  discountType: z.enum(["PERCENT", "FREE_SHIPPING", "FIXED_VND"]),
  discountValue: z.number().int().min(1),
  maxDiscountVnd: z.number().int().min(0).nullable().optional(),
  minOrderVnd: z.number().int().min(0).default(0),
  maxTotalUses: z.number().int().min(1).nullable().optional(),
  maxUsesPerUser: z.number().int().min(1).default(1),
  startsAt: z.string().optional(),
  expiresAt: z.string(),
});

export async function GET() {
  try {
    await requireRole(FOUNDER_OR_ADMIN);
    const vouchers = await prisma.voucher.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: {
        owner: { select: { id: true, email: true, name: true } },
        _count: { select: { redemptions: true } },
      },
    });
    return jsonOk({ vouchers });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const parsed = CreateVoucherSchema.parse(await req.json());

    const existing = await prisma.voucher.findUnique({ where: { code: parsed.code } });
    if (existing) {
      return jsonError("Mã voucher đã tồn tại.", 409, "DUPLICATE_CODE");
    }

    const voucher = await prisma.voucher.create({
      data: {
        code: parsed.code,
        title: parsed.title,
        description: parsed.description || null,
        discountType: parsed.discountType,
        discountValue: parsed.discountValue,
        maxDiscountVnd: parsed.maxDiscountVnd ?? null,
        minOrderVnd: parsed.minOrderVnd,
        maxTotalUses: parsed.maxTotalUses ?? null,
        maxUsesPerUser: parsed.maxUsesPerUser,
        startsAt: parsed.startsAt ? new Date(parsed.startsAt) : new Date(),
        expiresAt: new Date(parsed.expiresAt),
        isActive: true,
      },
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "VOUCHER_CREATED",
      targetType: "Voucher",
      targetId: voucher.id,
      afterJson: { code: voucher.code, discountType: voucher.discountType },
    });

    return jsonOk({ voucher }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
