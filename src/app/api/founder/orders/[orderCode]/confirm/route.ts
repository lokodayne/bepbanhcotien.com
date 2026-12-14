import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { BACKOFFICE_ROLES, requireRole } from "@/lib/security/rbac";
import { canTransitionOrderStatus } from "@/lib/business/order-state";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const ConfirmSchema = z.object({
  estimatedDeliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  estimatedDeliverySlot: z.string().min(3).max(40),
  adminNote: z.string().trim().max(500).optional(),
});

export async function POST(req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(BACKOFFICE_ROLES);
    const { orderCode } = await context.params;
    const parsed = ConfirmSchema.parse(await req.json());

    const order = await prisma.order.findUnique({ where: { orderCode } });
    if (!order) return jsonError("Không tìm thấy đơn hàng.", 404, "ORDER_NOT_FOUND");

    if (!canTransitionOrderStatus(order.status, "CONFIRMED")) {
      return jsonError(`Không thể xác nhận đơn từ trạng thái ${order.status}.`, 400, "INVALID_TRANSITION");
    }

    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CONFIRMED",
          estimatedDeliveryDate: new Date(`${parsed.estimatedDeliveryDate}T00:00:00+07:00`),
          estimatedDeliverySlot: parsed.estimatedDeliverySlot,
          adminNote: parsed.adminNote || order.adminNote,
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "CONFIRMED",
          changedByUserId: session.userId,
          note: parsed.adminNote || `Dự kiến giao ${parsed.estimatedDeliveryDate} (${parsed.estimatedDeliverySlot})`,
        },
      });
      return o;
    });

    await dispatchNotification({
      userId: order.userId,
      type: "ORDER_CONFIRMED",
      title: `Đơn hàng ${order.orderCode} đã được xác nhận`,
      body: `Dự kiến giao ngày ${parsed.estimatedDeliveryDate}, khung giờ ${parsed.estimatedDeliverySlot}.`,
      linkUrl: `/orders/${order.orderCode}`,
      sendEmail: true,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ORDER_CONFIRMED",
      targetType: "Order",
      targetId: order.id,
      before: { status: order.status },
      after: { status: "CONFIRMED", ...parsed },
    });

    return jsonOk({ order: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
