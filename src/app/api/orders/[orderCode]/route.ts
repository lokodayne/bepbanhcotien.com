import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { generateVietQr, getBankNameFromBin } from "@/lib/payments/vietqr";
import { canCustomerCancelOrder } from "@/lib/business/order-state";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    const session = await requireSession();
    const { orderCode } = await context.params;

    const order = await prisma.order.findUnique({
      where: { orderCode },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
        payment: {
          include: {
            transactions: {
              orderBy: { occurredAt: "desc" },
              select: {
                id: true,
                provider: true,
                externalTxId: true,
                amountVnd: true,
                status: true,
                occurredAt: true,
              },
            },
          },
        },
        refunds: { orderBy: { createdAt: "desc" } },
        feedback: true,
        issueReports: {
          orderBy: { createdAt: "desc" },
          include: { history: { orderBy: { createdAt: "asc" } } },
        },
        slaCompensation: { include: { voucher: true } },
      },
    });

    if (!order) {
      return jsonError("Không tìm thấy đơn hàng.", 404, "ORDER_NOT_FOUND");
    }

    const isStaff = ["FOUNDER", "ADMIN", "STAFF"].includes(session.user.role);
    if (!isStaff && order.userId !== session.userId) {
      return jsonError("Bạn không có quyền xem đơn hàng này.", 403, "FORBIDDEN");
    }

    const isBankConfigured = Boolean(
      order.payment?.bankBin && order.payment?.bankAccountNumber
    );
    const qrResult =
      order.payment && isBankConfigured
        ? await generateVietQr({
            bankBin: order.payment.bankBin,
            accountNumber: order.payment.bankAccountNumber,
            accountName: order.payment.bankAccountName,
            amountVnd: order.payment.amountVnd,
            transferContent: order.payment.transferContent,
            existingPayload: order.payment.qrPayload,
            renderImage: true,
          })
        : null;

    const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });

    return jsonOk({
      order: {
        ...order,
        canCancel: canCustomerCancelOrder(order.status),
        configuredCancellationFeeVnd: settings?.cancellationFeeVnd ?? 0,
        payment: order.payment
          ? {
              ...order.payment,
              bankName: getBankNameFromBin(order.payment.bankBin),
              isBankConfigured,
              qrSource: qrResult?.source || "unconfigured",
              qrDataUrl: qrResult?.qrDataUrl || null,
            }
          : null,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
