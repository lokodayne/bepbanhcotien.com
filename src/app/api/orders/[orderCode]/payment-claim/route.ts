import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { dispatchNotification, dispatchStaffNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { orderCode } = await context.params;

    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: { payment: true },
    });

    if (!order || order.userId !== session.userId) {
      return jsonError("Không tìm thấy đơn hàng.", 404, "ORDER_NOT_FOUND");
    }

    if (!order.payment) {
      return jsonError("Không tìm thấy thông tin thanh toán.", 404, "PAYMENT_NOT_FOUND");
    }

    // NEVER mark PAID from customer click! Only transition UNPAID -> AWAITING_VERIFICATION.
    if (order.payment.status === "PAID") {
      return jsonOk({ status: "PAID", message: "Đơn hàng đã được xác nhận thanh toán." });
    }

    if (order.payment.status !== "UNPAID" && order.payment.status !== "PAYMENT_FAILED") {
      return jsonOk({
        status: order.payment.status,
        message: "Yêu cầu đang chờ Bếp Bánh Cô Tiên đối soát giao dịch ngân hàng.",
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: order.payment!.id },
        data: { status: "AWAITING_VERIFICATION" },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { paymentStatus: "AWAITING_VERIFICATION" },
      });
    });

    await dispatchNotification({
      userId: session.userId,
      type: "PAYMENT_AWAITING_VERIFICATION",
      title: `Đang chờ xác minh thanh toán ${order.orderCode}`,
      body: "Bếp đã ghi nhận thông báo chuyển khoản và sẽ đối soát giao dịch thực tế trước khi xác nhận.",
      linkUrl: `/orders/${order.orderCode}`,
    });

    await dispatchStaffNotification({
      type: "PAYMENT_AWAITING_VERIFICATION",
      title: `Cần đối soát VietQR đơn ${order.orderCode}`,
      body: `Khách báo đã chuyển ${order.payment.amountVnd.toLocaleString("vi-VN")}đ (nội dung ${order.payment.transferContent}). Vui lòng đối soát sao kê để xác nhận.`,
      linkUrl: `/founder/orders/${order.orderCode}`,
      tag: `staff-payment-${order.orderCode}`,
      requireInteraction: true,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "CUSTOMER_CLAIMED_VIETQR_TRANSFER",
      targetType: "Payment",
      targetId: order.payment.id,
      afterJson: { status: "AWAITING_VERIFICATION" },
    });

    return jsonOk({
      status: "AWAITING_VERIFICATION",
      message: "Đã gửi yêu cầu đối soát. Thanh toán chỉ được xác nhận sau khi hệ thống/Admin kiểm tra giao dịch thực tế.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
