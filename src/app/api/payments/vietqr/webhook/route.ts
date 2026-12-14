import { NextRequest } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { extractOrderTransferCode, verifyBankWebhookAuth } from "@/lib/payments/vietqr";
import { adjustRewardPoints } from "@/lib/business/rewards";
import { dispatchNotification, dispatchStaffNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

/**
 * Accepts both standard VietQR webhook payloads AND SePay / Casso / VietQR Pro bank-sync payloads.
 */
const WebhookSchema = z
  .object({
    externalTxId: z.string().min(2).max(120).optional(),
    id: z.union([z.string(), z.number()]).optional(),
    referenceCode: z.string().min(2).max(120).optional(),
    transferContent: z.string().min(4).max(300).optional(),
    content: z.string().min(4).max(300).optional(),
    description: z.string().min(4).max(300).optional(),
    amountVnd: z.number().int().positive().optional(),
    transferAmount: z.number().int().positive().optional(),
    amount: z.number().int().positive().optional(),
    transferType: z.string().optional(),
    occurredAt: z.string().optional(),
    transactionDate: z.string().optional(),
    provider: z.string().optional(),
    gateway: z.string().optional(),
  })
  .transform((d, ctx) => {
    const externalTxId = String(d.externalTxId ?? d.referenceCode ?? d.id ?? "").trim();
    const rawContent = (d.transferContent ?? d.content ?? d.description ?? "").trim();
    const amountVnd = d.amountVnd ?? d.transferAmount ?? d.amount ?? 0;

    if (!externalTxId || externalTxId.length < 2) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Thiếu mã giao dịch (externalTxId)." });
      return z.NEVER;
    }
    if (!rawContent || rawContent.length < 4) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Thiếu nội dung chuyển khoản." });
      return z.NEVER;
    }
    if (!amountVnd || amountVnd <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Số tiền giao dịch không hợp lệ." });
      return z.NEVER;
    }

    return {
      externalTxId,
      rawContent,
      amountVnd,
      transferType: d.transferType,
      occurredAt: d.occurredAt || d.transactionDate,
      provider: d.provider || d.gateway || "vietqr-webhook",
    };
  });

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();

    if (!verifyBankWebhookAuth(req.headers, rawBody)) {
      return jsonError("Chữ ký hoặc mã xác thực webhook không hợp lệ.", 401, "INVALID_SIGNATURE");
    }

    const parsed = WebhookSchema.parse(JSON.parse(rawBody));

    // Ignore outgoing transfers if a bank webhook sends both "in" and "out"
    if (parsed.transferType && parsed.transferType.toLowerCase() === "out") {
      return jsonOk({ ignored: true, reason: "OUTGOING_TRANSFER" });
    }

    const normalizedContent = extractOrderTransferCode(parsed.rawContent);

    // Idempotency check on externalTxId
    const existingTx = await prisma.paymentTransaction.findUnique({
      where: { externalTxId: parsed.externalTxId },
    });
    if (existingTx) {
      return jsonOk({ duplicate: true, status: existingTx.status });
    }

    const payment = await prisma.payment.findFirst({
      where: { transferContent: normalizedContent },
      include: { order: true },
    });
    if (!payment) {
      return jsonError("Không tìm thấy đơn hàng khớp nội dung chuyển khoản.", 404, "PAYMENT_NOT_FOUND");
    }

    if (parsed.amountVnd < payment.amountVnd) {
      await prisma.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          provider: parsed.provider,
          externalTxId: parsed.externalTxId,
          amountVnd: parsed.amountVnd,
          transferContent: normalizedContent,
          status: "PAYMENT_FAILED",
          rawPayloadJson: parsed as unknown as Prisma.InputJsonValue,
          occurredAt: parsed.occurredAt ? new Date(parsed.occurredAt) : new Date(),
        },
      });
      await dispatchStaffNotification({
        type: "PAYMENT_AWAITING_VERIFICATION",
        title: `Cảnh báo chuyển thiếu tiền đơn ${payment.order.orderCode}`,
        body: `Nhận ${parsed.amountVnd.toLocaleString("vi-VN")}đ nhưng tổng đơn là ${payment.amountVnd.toLocaleString("vi-VN")}đ. Cần kiểm tra đối soát thủ công.`,
        linkUrl: `/founder/orders/${payment.order.orderCode}`,
        requireInteraction: true,
      });
      return jsonError("Số tiền chuyển khoản nhỏ hơn tổng đơn hàng.", 400, "AMOUNT_MISMATCH");
    }

    const now = new Date();
    const shouldAutoConfirm = payment.order.status === "PENDING_CONFIRMATION";

    await prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          provider: parsed.provider,
          externalTxId: parsed.externalTxId,
          amountVnd: parsed.amountVnd,
          transferContent: normalizedContent,
          status: "PAID",
          rawPayloadJson: parsed as unknown as Prisma.InputJsonValue,
          occurredAt: parsed.occurredAt ? new Date(parsed.occurredAt) : now,
        },
      });

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          verifiedAt: now,
          verifiedBankRef: parsed.externalTxId,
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
            note: `Tự động chuyển sang Đã xác nhận sau khi nhận thanh toán VietQR (Mã GD: ${parsed.externalTxId}).`,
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
      title: `Thanh toán thành công ${payment.order.orderCode}`,
      body: shouldAutoConfirm
        ? `Đã nhận ${parsed.amountVnd.toLocaleString("vi-VN")}đ qua VietQR. Đơn hàng của bạn đã tự động chuyển sang bước Đã xác nhận.`
        : `Hệ thống đã xác nhận chuyển khoản ${parsed.amountVnd.toLocaleString("vi-VN")}đ qua VietQR.`,
      linkUrl: `/orders/${payment.order.orderCode}`,
      sendEmail: true,
    });

    if (shouldAutoConfirm) {
      await dispatchNotification({
        userId: payment.order.userId,
        type: "ORDER_CONFIRMED",
        title: `Đơn ${payment.order.orderCode} đã được xác nhận`,
        body: "Thanh toán VietQR đã hoàn tất. Bếp Bánh Cô Tiên đã chuyển đơn của bạn sang bước Đã xác nhận để chuẩn bị làm bánh.",
        linkUrl: `/orders/${payment.order.orderCode}`,
      });
    }

    await dispatchStaffNotification({
      type: "PAYMENT_PAID",
      title: shouldAutoConfirm
        ? `Đã nhận tiền VietQR — Đơn ${payment.order.orderCode} đã xác nhận`
        : `Đã nhận VietQR đơn ${payment.order.orderCode}`,
      body: `Đã nhận ${parsed.amountVnd.toLocaleString("vi-VN")}đ (Mã GD: ${parsed.externalTxId}). ${
        shouldAutoConfirm ? "Đơn đã tự động chuyển sang bước Đã xác nhận." : ""
      }`,
      linkUrl: `/founder/orders/${payment.order.orderCode}`,
      requireInteraction: true,
    });

    await writeAuditLog({
      action: "PAYMENT_VERIFIED_WEBHOOK",
      targetType: "Payment",
      targetId: payment.id,
      afterJson: {
        externalTxId: parsed.externalTxId,
        amountVnd: parsed.amountVnd,
        autoConfirmed: shouldAutoConfirm,
      },
    });

    return jsonOk({
      verified: true,
      orderCode: payment.order.orderCode,
      status: "PAID",
      orderStatus: shouldAutoConfirm ? "CONFIRMED" : payment.order.status,
      autoConfirmed: shouldAutoConfirm,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
