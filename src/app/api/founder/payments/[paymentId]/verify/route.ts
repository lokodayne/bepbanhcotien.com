import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { adjustRewardPoints } from "@/lib/business/rewards";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const VerifyPaymentSchema = z.object({
  bankRef: z.string().trim().min(3, "Vui lòng nhập mã giao dịch ngân hàng đối soát thực tế.").max(120),
});

export async function POST(req: NextRequest, context: { params: Promise<{ paymentId: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { paymentId } = await context.params;
    const { bankRef } = VerifyPaymentSchema.parse(await req.json());

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });
    if (!payment) return jsonError("Không tìm thấy giao dịch thanh toán.", 404, "PAYMENT_NOT_FOUND");
    if (payment.status === "PAID") {
      return jsonOk({ alreadyPaid: true });
    }

    const now = new Date();
    const shouldAutoConfirm = payment.order.status === "PENDING_CONFIRMATION";

    await prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          provider: "manual-founder-verification",
          externalTxId: `MANUAL-${bankRef}`,
          amountVnd: payment.amountVnd,
          transferContent: payment.transferContent,
          status: "PAID",
          occurredAt: now,
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          verifiedAt: now,
          verifiedByUserId: session.userId,
          verifiedBankRef: bankRef,
        },
      });

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: "PAID",
          ...(shouldAutoConfirm
            ? {
                status: "CONFIRMED",
                estimatedDeliveryDate:
                  payment.order.estimatedDeliveryDate ?? payment.order.requestedDeliveryDate,
                estimatedDeliverySlot:
                  payment.order.estimatedDeliverySlot ?? payment.order.requestedDeliverySlot,
              }
            : {}),
        },
      });

      if (shouldAutoConfirm) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: payment.orderId,
            fromStatus: "PENDING_CONFIRMATION",
            toStatus: "CONFIRMED",
            changedByUserId: session.userId,
            note: `Tự động chuyển sang Đã xác nhận sau khi đối soát nhận tiền VietQR (${bankRef}).`,
          },
        });
      }
    });

    const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
    const pointsPer10k = settings?.pointsPer10kVnd ?? 1;
    const earnedPoints = Math.floor(payment.amountVnd / 10000) * pointsPer10k;
    if (earnedPoints > 0) {
      await adjustRewardPoints({
        userId: payment.order.userId,
        deltaPoints: earnedPoints,
        reason: `Tích điểm thanh toán đơn ${payment.order.orderCode}`,
        orderId: payment.orderId,
        createdByUserId: session.userId,
      });
      await dispatchNotification({
        userId: payment.order.userId,
        type: "REWARD_UPDATED",
        title: `Cộng +${earnedPoints} điểm thưởng`,
        body: `Bạn vừa nhận ${earnedPoints} điểm từ thanh toán đơn ${payment.order.orderCode}.`,
        linkUrl: "/rewards",
      });
    }

    await dispatchNotification({
      userId: payment.order.userId,
      type: "PAYMENT_PAID",
      title: `Xác nhận thanh toán đơn ${payment.order.orderCode}`,
      body: shouldAutoConfirm
        ? `Bếp đã đối soát nhận tiền ${payment.amountVnd.toLocaleString("vi-VN")}đ (${bankRef}). Đơn hàng đã chuyển sang bước Đã xác nhận.`
        : `Bếp đã đối soát thành công giao dịch ${bankRef} (${payment.amountVnd.toLocaleString("vi-VN")}đ).`,
      linkUrl: `/orders/${payment.order.orderCode}`,
      sendEmail: true,
    });

    if (shouldAutoConfirm) {
      await dispatchNotification({
        userId: payment.order.userId,
        type: "ORDER_CONFIRMED",
        title: `Đơn ${payment.order.orderCode} đã được xác nhận`,
        body: "Thanh toán VietQR đã được xác minh. Đơn của bạn đã chuyển sang bước Đã xác nhận.",
        linkUrl: `/orders/${payment.order.orderCode}`,
      });
    }

    await writeAuditLog({
      actorUserId: session.userId,
      action: "PAYMENT_MANUALLY_VERIFIED",
      targetType: "Payment",
      targetId: payment.id,
      afterJson: { bankRef, amountVnd: payment.amountVnd, autoConfirmed: shouldAutoConfirm },
    });

    return jsonOk({
      verified: true,
      status: "PAID",
      orderStatus: shouldAutoConfirm ? "CONFIRMED" : payment.order.status,
      autoConfirmed: shouldAutoConfirm,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
