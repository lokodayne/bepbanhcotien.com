import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const CompleteRefundSchema = z.object({
  note: z.string().trim().min(3, "Vui lòng nhập ghi chú giao dịch hoàn tiền thực tế.").max(500),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id } = await context.params;
    const { note } = CompleteRefundSchema.parse(await req.json());

    const refund = await prisma.refund.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!refund) return jsonError("Không tìm thấy yêu cầu hoàn tiền.", 404, "REFUND_NOT_FOUND");
    if (refund.status === "COMPLETED") return jsonOk({ refund });

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      const r = await tx.refund.update({
        where: { id },
        data: {
          status: "COMPLETED",
          note,
          processedByUserId: session.userId,
          completedAt: now,
        },
      });

      await tx.payment.update({
        where: { id: refund.paymentId },
        data: { status: "REFUNDED" },
      });

      await tx.order.update({
        where: { id: refund.orderId },
        data: { paymentStatus: "REFUNDED" },
      });

      return r;
    });

    await dispatchNotification({
      userId: refund.order.userId,
      type: "REFUND_UPDATE",
      title: `Hoàn tiền hoàn tất cho đơn ${refund.order.orderCode}`,
      body: `Số tiền ${refund.amountVnd.toLocaleString("vi-VN")}đ đã được chuyển khoản hoàn trả.`,
      linkUrl: `/orders/${refund.order.orderCode}`,
      sendEmail: true,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "REFUND_COMPLETED",
      targetType: "Refund",
      targetId: refund.id,
      afterJson: { amountVnd: refund.amountVnd, note },
    });

    return jsonOk({ refund: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
