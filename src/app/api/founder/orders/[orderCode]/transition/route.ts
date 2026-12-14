import { NextRequest } from "next/server";
import { z } from "zod";
import { OrderStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { BACKOFFICE_ROLES, requireRole } from "@/lib/security/rbac";
import { canTransitionOrderStatus } from "@/lib/business/order-state";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const TransitionSchema = z.object({
  toStatus: z.enum(["PREPARING", "READY_FOR_DELIVERY", "OUT_FOR_DELIVERY", "DELIVERED"]),
  note: z.string().trim().max(500).optional(),
});

export async function POST(req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(BACKOFFICE_ROLES);
    const { orderCode } = await context.params;
    const { toStatus, note } = TransitionSchema.parse(await req.json());

    const order = await prisma.order.findUnique({ where: { orderCode } });
    if (!order) return jsonError("Không tìm thấy đơn hàng.", 404, "ORDER_NOT_FOUND");

    if (!canTransitionOrderStatus(order.status, toStatus as OrderStatus)) {
      return jsonError(
        `Không thể chuyển trạng thái từ ${order.status} sang ${toStatus}.`,
        400,
        "INVALID_TRANSITION"
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.order.update({
        where: { id: order.id },
        data: {
          status: toStatus as OrderStatus,
          ...(toStatus === "DELIVERED" ? { deliveredAt: new Date() } : {}),
          ...(note ? { adminNote: note } : {}),
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: toStatus as OrderStatus,
          changedByUserId: session.userId,
          note: note || null,
        },
      });
      return o;
    });

    const notifMap: Record<string, { type: "ORDER_PREPARING" | "ORDER_OUT_FOR_DELIVERY" | "ORDER_DELIVERED"; title: string }> = {
      PREPARING: { type: "ORDER_PREPARING", title: `Đơn ${order.orderCode} đang được chuẩn bị` },
      READY_FOR_DELIVERY: { type: "ORDER_PREPARING", title: `Đơn ${order.orderCode} đã sẵn sàng giao` },
      OUT_FOR_DELIVERY: { type: "ORDER_OUT_FOR_DELIVERY", title: `Đơn ${order.orderCode} đang được giao` },
      DELIVERED: { type: "ORDER_DELIVERED", title: `Đơn ${order.orderCode} đã giao thành công` },
    };

    const info = notifMap[toStatus];
    if (info) {
      await dispatchNotification({
        userId: order.userId,
        type: info.type,
        title: info.title,
        body: note || "Cập nhật tiến trình đơn hàng từ Bếp Bánh Cô Tiên.",
        linkUrl: `/orders/${order.orderCode}`,
        sendEmail: toStatus === "OUT_FOR_DELIVERY" || toStatus === "DELIVERED",
      });
    }

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ORDER_STATUS_TRANSITION",
      targetType: "Order",
      targetId: order.id,
      before: { status: order.status },
      after: { status: toStatus, note },
    });

    return jsonOk({ order: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
