import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { BACKOFFICE_ROLES, requireRole } from "@/lib/security/rbac";
import { canTransitionOrderStatus } from "@/lib/business/order-state";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const RejectSchema = z.object({
  reason: z.string().trim().min(5, "Bắt buộc nhập lý do từ chối đơn.").max(500),
});

export async function POST(req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(BACKOFFICE_ROLES);
    const { orderCode } = await context.params;
    const { reason } = RejectSchema.parse(await req.json());

    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: { items: true, payment: true },
    });
    if (!order) return jsonError("Không tìm thấy đơn hàng.", 404, "ORDER_NOT_FOUND");

    if (!canTransitionOrderStatus(order.status, "REJECTED")) {
      return jsonError(`Không thể từ chối đơn từ trạng thái ${order.status}.`, 400, "INVALID_TRANSITION");
    }

    const isPaid = order.paymentStatus === "PAID";

    await prisma.$transaction(async (tx) => {
      for (const item of order.items) {
        await tx.inventory.updateMany({
          where: { productId: item.productId, trackInventory: true },
          data: { stock: { increment: item.quantity } },
        });
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: "REJECTED",
          rejectionReason: reason,
          cancellationFeeVnd: 0,
          ...(isPaid ? { paymentStatus: "REFUND_PENDING" } : {}),
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "REJECTED",
          changedByUserId: session.userId,
          note: `Từ chối đơn: ${reason}`,
        },
      });

      if (isPaid && order.payment) {
        await tx.payment.update({
          where: { id: order.payment.id },
          data: { status: "REFUND_PENDING" },
        });
        await tx.refund.create({
          data: {
            orderId: order.id,
            paymentId: order.payment.id,
            amountVnd: order.totalVnd,
            status: "PENDING",
            reason: `Cửa hàng từ chối đơn (không thu phí): ${reason}`,
          },
        });
      }
    });

    await dispatchNotification({
      userId: order.userId,
      type: "ORDER_REJECTED",
      title: `Đơn hàng ${order.orderCode} đã bị từ chối`,
      body: isPaid
        ? `Lý do: ${reason}. Yêu cầu hoàn tiền ${order.totalVnd.toLocaleString("vi-VN")}đ đã được tạo.`
        : `Lý do: ${reason}.`,
      linkUrl: `/orders/${order.orderCode}`,
      sendEmail: true,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ORDER_REJECTED",
      targetType: "Order",
      targetId: order.id,
      before: { status: order.status },
      after: { status: "REJECTED", reason, refundCreated: isPaid },
    });

    return jsonOk({ rejected: true, refundCreated: isPaid });
  } catch (err) {
    return handleApiError(err);
  }
}
