import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireSession();
    const userId = session.userId;
    const isAdmin = ["FOUNDER", "ADMIN", "STAFF"].includes(session.user.role);
    const now = new Date();

    const [
      customerOrders,
      customerPaidAgg,
      customerPendingAgg,
      customerVouchersRaw,
      rewardAccount,
      customerRefundPending,
    ] = await Promise.all([
      prisma.order.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          orderCode: true,
          status: true,
          paymentStatus: true,
          totalVnd: true,
          createdAt: true,
        },
      }),
      prisma.order.aggregate({
        where: { userId, paymentStatus: "PAID" },
        _sum: { totalVnd: true },
        _count: { id: true },
      }),
      prisma.order.aggregate({
        where: { userId, paymentStatus: { in: ["UNPAID", "AWAITING_VERIFICATION"] }, status: { notIn: ["CANCELLED", "REJECTED"] } },
        _sum: { totalVnd: true },
        _count: { id: true },
      }),
      prisma.voucher.findMany({
        where: {
          deletedAt: null,
          OR: [
            { ownerUserId: userId },
            { ownerUserId: null, isWelcomeGift: false, isSlaCompensation: false },
          ],
        },
        include: {
          redemptions: { where: { userId }, select: { id: true } },
          _count: { select: { redemptions: true } },
        },
        orderBy: { expiresAt: "asc" },
      }),
      prisma.rewardAccount.findUnique({ where: { userId } }),
      prisma.refund.count({ where: { order: { userId }, status: "PENDING" } }),
    ]);

    const totalCustomerOrders = await prisma.order.count({ where: { userId } });
    const deliveredCustomerOrders = await prisma.order.count({
      where: { userId, status: "DELIVERED" },
    });
    const inProgressCustomerOrders = await prisma.order.count({
      where: {
        userId,
        status: { in: ["PENDING_CONFIRMATION", "CONFIRMED", "PREPARING", "READY_FOR_DELIVERY", "OUT_FOR_DELIVERY"] },
      },
    });

    const vouchers = customerVouchersRaw.map((v) => {
      const usedByUser = v.redemptions.length;
      const exhaustedTotal = v.maxTotalUses !== null && v._count.redemptions >= v.maxTotalUses;
      const isExpired = v.expiresAt <= now;
      const isUsable = v.isActive && !isExpired && !exhaustedTotal && usedByUser < v.maxUsesPerUser;
      return {
        id: v.id,
        code: v.code,
        title: v.title,
        discountType: v.discountType,
        discountValue: v.discountValue,
        maxDiscountVnd: v.maxDiscountVnd,
        minOrderVnd: v.minOrderVnd,
        expiresAt: v.expiresAt,
        isUsable,
        isUsed: usedByUser >= v.maxUsesPerUser,
        isExpired,
        isWelcomeGift: v.isWelcomeGift,
      };
    });

    const usableVouchers = vouchers.filter((v) => v.isUsable);
    const usedVouchersCount = vouchers.filter((v) => v.isUsed).length;

    let adminSummary = null;
    if (isAdmin) {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const [
        totalOrders,
        pendingOrders,
        deliveredOrders,
        paidOrdersCount,
        paidRevAgg,
        completedRevAgg,
        refundPendingAgg,
        awaitingVerifyCount,
        totalProductsCount,
        outOfStockCount,
        pendingImageReviewCount,
        activeVouchersCount,
        voucherRedemptionsCount,
        newCustomersCount,
        openIssuesCount,
        topItems,
        recentOrdersSeries,
      ] = await Promise.all([
        prisma.order.count(),
        prisma.order.count({ where: { status: "PENDING_CONFIRMATION" } }),
        prisma.order.count({ where: { status: "DELIVERED" } }),
        prisma.order.count({ where: { paymentStatus: "PAID" } }),
        prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { totalVnd: true } }),
        prisma.order.aggregate({ where: { status: "DELIVERED", paymentStatus: "PAID" }, _sum: { totalVnd: true } }),
        prisma.refund.aggregate({ where: { status: "PENDING" }, _sum: { amountVnd: true } }),
        prisma.payment.count({ where: { status: "AWAITING_VERIFICATION" } }),
        prisma.product.count({ where: { deletedAt: null } }),
        prisma.inventory.count({ where: { trackInventory: true, stock: { lte: 0 }, product: { deletedAt: null } } }),
        prisma.product.count({ where: { deletedAt: null, imageStatus: "PENDING_REVIEW" } }),
        prisma.voucher.count({ where: { deletedAt: null, isActive: true, expiresAt: { gt: now } } }),
        prisma.voucherRedemption.count(),
        prisma.user.count({ where: { role: "CUSTOMER", deletedAt: null, createdAt: { gte: thirtyDaysAgo } } }),
        prisma.issueReport.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
        prisma.orderItem.groupBy({
          by: ["productId", "productNameSnapshot"],
          _sum: { quantity: true, lineTotalVnd: true },
          orderBy: { _sum: { quantity: "desc" } },
          take: 5,
        }),
        prisma.order.findMany({
          where: { createdAt: { gte: thirtyDaysAgo } },
          select: { createdAt: true, totalVnd: true, paymentStatus: true },
          orderBy: { createdAt: "asc" },
        }),
      ]);

      const dailyMap = new Map<string, { date: string; orders: number; paidRevenueVnd: number }>();
      for (const o of recentOrdersSeries) {
        const key = o.createdAt.toISOString().slice(0, 10);
        const entry = dailyMap.get(key) || { date: key, orders: 0, paidRevenueVnd: 0 };
        entry.orders += 1;
        if (o.paymentStatus === "PAID") entry.paidRevenueVnd += o.totalVnd;
        dailyMap.set(key, entry);
      }

      adminSummary = {
        totalOrders,
        pendingOrders,
        deliveredOrders,
        paidOrdersCount,
        paidRevenueVnd: paidRevAgg._sum.totalVnd || 0,
        completedRevenueVnd: completedRevAgg._sum.totalVnd || 0,
        refundingAmountVnd: refundPendingAgg._sum.amountVnd || 0,
        awaitingVerifyCount,
        totalProductsCount,
        outOfStockCount,
        pendingImageReviewCount,
        activeVouchersCount,
        voucherRedemptionsCount,
        newCustomersCount,
        openIssuesCount,
        topProducts: topItems.map((t) => ({
          productId: t.productId,
          name: t.productNameSnapshot,
          quantitySold: t._sum.quantity || 0,
          revenueVnd: t._sum.lineTotalVnd || 0,
        })),
        timeSeries: Array.from(dailyMap.values()),
      };
    }

    return jsonOk({
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        avatarUrl: session.user.avatarUrl,
        role: session.user.role,
        emailVerified: Boolean(session.user.emailVerifiedAt),
        totpEnabled: session.user.totpEnabled,
        createdAt: session.user.createdAt,
      },
      customer: {
        totalSpentVnd: customerPaidAgg._sum.totalVnd || 0,
        paidOrdersCount: customerPaidAgg._count.id || 0,
        pendingPayVnd: customerPendingAgg._sum.totalVnd || 0,
        pendingPayCount: customerPendingAgg._count.id || 0,
        totalOrders: totalCustomerOrders,
        deliveredOrders: deliveredCustomerOrders,
        inProgressOrders: inProgressCustomerOrders,
        rewardPoints: rewardAccount?.balancePoints || 0,
        refundPendingCount: customerRefundPending,
        vouchersTotalCount: vouchers.length,
        usableVouchersCount: usableVouchers.length,
        usedVouchersCount,
        vouchers,
        recentOrders: customerOrders,
      },
      admin: adminSummary,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
