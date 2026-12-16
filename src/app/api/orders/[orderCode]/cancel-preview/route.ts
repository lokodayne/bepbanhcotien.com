import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { canCustomerCancelOrder } from "@/lib/business/order-state";
import { calculateCancellationRefund } from "@/lib/business/pricing";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    const session = await requireSession();
    const { orderCode } = await context.params;

    const order = await prisma.order.findUnique({ where: { orderCode } });
    if (!order || order.userId !== session.userId) {
      return jsonError("Không tìm thấy đơn hàng.", 404, "ORDER_NOT_FOUND");
    }

    if (!canCustomerCancelOrder(order.status)) {
      return jsonError(
        "Đơn hàng đã bắt đầu chuẩn bị hoặc hoàn tất nên không thể hủy trực tuyến.",
        400,
        "CANNOT_CANCEL"
      );
    }

    const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
    const paidAmountVnd = order.paymentStatus === "PAID" ? order.totalVnd : 0;
    const { cancellationFeeVnd, refundAmountVnd } = calculateCancellationRefund({
      paidAmountVnd,
      configuredCancellationFeeVnd: settings?.cancellationFeeVnd ?? 0,
      isStoreFault: false,
    });

    return jsonOk({
      canCancel: true,
      paidAmountVnd,
      cancellationFeeVnd,
      refundAmountVnd,
      refundStatusText:
        paidAmountVnd > 0
          ? "Muốn hoàn tiền vui lòng nhắn 0989223122 Zalo và gửi màn hình chụp đến Zalo."
          : "Đơn chưa thanh toán, không phát sinh hoàn tiền.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
