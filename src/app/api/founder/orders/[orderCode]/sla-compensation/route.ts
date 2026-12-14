import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const SlaSchema = z.object({
  type: z.enum(["PERCENT_15_MAX_45K", "FREE_SHIPPING"]),
  reason: z.string().trim().min(5, "Vui lòng nhập nguyên nhân cấp bồi thường SLA.").max(500),
});

export async function POST(req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { orderCode } = await context.params;
    const parsed = SlaSchema.parse(await req.json());

    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: { slaCompensation: true },
    });
    if (!order) return jsonError("Không tìm thấy đơn hàng.", 404, "ORDER_NOT_FOUND");
    if (order.slaCompensation) {
      return jsonError("Đơn hàng này đã được cấp voucher bồi thường SLA trước đó.", 409, "SLA_ALREADY_ISSUED");
    }

    const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
    const daysValid = settings?.slaCompensationDays ?? 30;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + daysValid * 24 * 60 * 60 * 1000);
    const code = `SLA-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const result = await prisma.$transaction(async (tx) => {
      const voucher = await tx.voucher.create({
        data: {
          code,
          title:
            parsed.type === "PERCENT_15_MAX_45K"
              ? "Bồi thường SLA: Giảm 15% (tối đa 45.000đ)"
              : "Bồi thường SLA: Miễn phí giao hàng",
          description: `Cấp cho đơn ${order.orderCode}: ${parsed.reason}`,
          discountType: parsed.type === "PERCENT_15_MAX_45K" ? "PERCENT" : "FREE_SHIPPING",
          discountValue: parsed.type === "PERCENT_15_MAX_45K" ? 15 : 100,
          maxDiscountVnd: parsed.type === "PERCENT_15_MAX_45K" ? 45000 : null,
          minOrderVnd: 0,
          maxTotalUses: 1,
          maxUsesPerUser: 1,
          startsAt: now,
          expiresAt,
          isActive: true,
          isSlaCompensation: true,
          ownerUserId: order.userId,
        },
      });

      const sla = await tx.slaCompensation.create({
        data: {
          orderId: order.id,
          userId: order.userId,
          voucherId: voucher.id,
          reason: parsed.reason,
          approvedByUserId: session.userId,
        },
      });

      return { voucher, sla };
    });

    await dispatchNotification({
      userId: order.userId,
      type: "VOUCHER_GRANTED",
      title: `Voucher bồi thường cho đơn ${order.orderCode}`,
      body: `Bếp gửi tặng bạn mã ${result.voucher.code} (${result.voucher.title}).`,
      linkUrl: "/vouchers",
      sendEmail: true,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "SLA_COMPENSATION_ISSUED",
      targetType: "SlaCompensation",
      targetId: result.sla.id,
      afterJson: { orderCode, voucherCode: result.voucher.code, reason: parsed.reason },
    });

    return jsonOk(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
