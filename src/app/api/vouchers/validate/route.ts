import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { calculateVoucherDiscount } from "@/lib/business/pricing";

export const runtime = "nodejs";

const ValidateSchema = z.object({
  code: z.string().trim().min(1, "Vui lòng nhập mã voucher.").toUpperCase(),
  subtotalVnd: z.number().int().min(0),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { code, subtotalVnd } = ValidateSchema.parse(await req.json());

    const voucher = await prisma.voucher.findFirst({
      where: { code, deletedAt: null },
      include: { _count: { select: { redemptions: true } } },
    });

    if (!voucher || !voucher.isActive) {
      return jsonError("Mã voucher không tồn tại hoặc đã ngừng áp dụng.", 404, "VOUCHER_INVALID");
    }

    if (voucher.ownerUserId && voucher.ownerUserId !== session.userId) {
      return jsonError("Voucher này thuộc về tài khoản khác.", 403, "VOUCHER_FORBIDDEN");
    }

    const now = new Date();
    if (voucher.startsAt > now || voucher.expiresAt <= now) {
      return jsonError("Voucher chưa đến hạn hoặc đã hết hạn.", 400, "VOUCHER_EXPIRED");
    }

    if (voucher.maxTotalUses !== null && voucher._count.redemptions >= voucher.maxTotalUses) {
      return jsonError("Voucher đã hết lượt sử dụng.", 400, "VOUCHER_EXHAUSTED");
    }

    const userUsed = await prisma.voucherRedemption.count({
      where: { voucherId: voucher.id, userId: session.userId },
    });
    if (userUsed >= voucher.maxUsesPerUser) {
      return jsonError("Bạn đã sử dụng hết lượt của voucher này.", 400, "VOUCHER_USED");
    }

    if (subtotalVnd < voucher.minOrderVnd) {
      return jsonError(
        `Đơn hàng tối thiểu ${voucher.minOrderVnd.toLocaleString("vi-VN")}đ để dùng voucher này.`,
        400,
        "VOUCHER_MIN_ORDER"
      );
    }

    const delivery = await prisma.deliveryConfiguration.findUnique({ where: { id: "default" } });
    const shippingFeeVnd = delivery?.baseShippingFeeVnd ?? 25000;
    const discountVnd = calculateVoucherDiscount(subtotalVnd, shippingFeeVnd, voucher);

    return jsonOk({
      voucher: {
        id: voucher.id,
        code: voucher.code,
        title: voucher.title,
        discountType: voucher.discountType,
        discountValue: voucher.discountValue,
        maxDiscountVnd: voucher.maxDiscountVnd,
        minOrderVnd: voucher.minOrderVnd,
        estimatedDiscountVnd: discountVnd,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
