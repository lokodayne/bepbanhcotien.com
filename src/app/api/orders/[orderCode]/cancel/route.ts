import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { canCustomerCancelOrder } from "@/lib/business/order-state";
import { calculateCancellationRefund } from "@/lib/business/pricing";
import { dispatchNotification, dispatchStaffNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const CancelSchema = z.object({
  reason: z.string().trim().min(5, "Vui lòng nhập lý do hủy đơn (tối thiểu 5 ký tự).").max(500),
});

export async function POST(req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { orderCode } = await context.params;
    const { reason } = CancelSchema.parse(await req.json());

    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: { items: true, payment: true },
    });
    if (!order || order.userId !== session.userId) {
      return jsonError("Không tìm thấy đơn hàng.", 404, "ORDER_NOT_FOUND");
    }

    if (!canCustomerCancelOrder(order.status)) {
      return jsonError("Đơn hàng đã bắt đầu chuẩn bị nên không thể hủy.", 400, "CANNOT_CANCEL");
    }

    const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
    const paidAmountVnd = order.paymentStatus === "PAID" ? order.totalVnd : 0;
    const { cancellationFeeVnd, refundAmountVnd } = calculateCancellationRefund({
      paidAmountVnd,
      configuredCancellationFeeVnd: settings?.cancellationFeeVnd ?? 0,
      isStoreFault: false,
    });

    await prisma.$transaction(async (tx) => {
      // Restore stock
      for (const item of order.items) {
        await tx.inventory.updateMany({
          where: { productId: item.productId, trackInventory: true },
          data: { stock: { increment: item.quantity } },
        });
      }

      const nextPaymentStatus = paidAmountVnd > 0 && refundAmountVnd > 0 ? "REFUND_PENDING" : order.paymentStatus;

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED",
          paymentStatus: nextPaymentStatus,
          cancellationFeeVnd,
          cancellationReason: reason,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "CANCELLED",
          changedByUserId: session.userId,
          note: `Khách hủy đơn: ${reason}`,
        },
      });

      if (paidAmountVnd > 0 && refundAmountVnd > 0 && order.payment) {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: { status: "REFUND_PENDING" },
        });
        await tx.refund.create({
          data: {
            orderId: order.id,
            paymentId: order.payment.id,
            amountVnd: refundAmountVnd,
            status: "PENDING",
            reason: `Khách hủy đơn: ${reason}`,
          },
        });
      }
    });

    await dispatchNotification({
      userId: session.userId,
      type: "ORDER_CANCELLED",
      title: `Đã hủy đơn hàng ${order.orderCode}`,
      body:
        refundAmountVnd > 0
          ? `Yêu cầu hoàn ${refundAmountVnd.toLocaleString("vi-VN")}đ đã được tạo và đang chờ xử lý.`
          : "Đơn hàng của bạn đã được hủy theo yêu cầu.",
      linkUrl: `/orders/${order.orderCode}`,
      sendEmail: true,
    });

    await dispatchStaffNotification({
      type: refundAmountVnd > 0 ? "REFUND_UPDATE" : "ORDER_CANCELLED",
      title:
        refundAmountVnd > 0
          ? `Khách hủy đơn ${order.orderCode} — Cần hoàn tiền`
          : `Khách hủy đơn ${order.orderCode}`,
      body:
        refundAmountVnd > 0
          ? `Lý do: ${reason}. Cần hoàn ${refundAmountVnd.toLocaleString("vi-VN")}đ qua chuyển khoản.`
          : `Lý do: ${reason}. Tồn kho đã được hoàn lại tự động.`,
      linkUrl: `/founder/orders/${order.orderCode}`,
      requireInteraction: true,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ORDER_CANCELLED_BY_CUSTOMER",
      targetType: "Order",
      targetId: order.id,
      afterJson: { reason, cancellationFeeVnd, refundAmountVnd },
    });

    return jsonOk({ cancelled: true, cancellationFeeVnd, refundAmountVnd });
  } catch (err) {
    return handleApiError(err);
  }
}
