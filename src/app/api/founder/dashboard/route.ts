import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { BACKOFFICE_ROLES, requireRole } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireRole(BACKOFFICE_ROLES);

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalOrders,
      pendingOrders,
      deliveredOrders,
      paidRevenueAgg,
      completedRevenueAgg,
      refundPendingAgg,
      outOfStockCount,
      voucherRedemptionsCount,
      newCustomersCount,
      topItems,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: "PENDING_CONFIRMATION" } }),
      prisma.order.count({ where: { status: "DELIVERED" } }),
      prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { totalVnd: true } }),
      prisma.order.aggregate({
        where: { status: "DELIVERED", paymentStatus: "PAID" },
        _sum: { totalVnd: true },
      }),
      prisma.refund.aggregate({ where: { status: "PENDING" }, _sum: { amountVnd: true } }),
      prisma.inventory.count({
        where: { trackInventory: true, stock: { lte: 0 }, product: { deletedAt: null } },
      }),
      prisma.voucherRedemption.count(),
      prisma.user.count({
        where: { role: "CUSTOMER", deletedAt: null, createdAt: { gte: thirtyDaysAgo } },
      }),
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
    for (const o of recentOrders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      const entry = dailyMap.get(key) || { date: key, orders: 0, paidRevenueVnd: 0 };
      entry.orders += 1;
      if (o.paymentStatus === "PAID") entry.paidRevenueVnd += o.totalVnd;
      dailyMap.set(key, entry);
    }

    return jsonOk({
      kpis: {
        totalOrders,
        pendingOrders,
        deliveredOrders,
        paidRevenueVnd: paidRevenueAgg._sum.totalVnd || 0,
        completedRevenueVnd: completedRevenueAgg._sum.totalVnd || 0,
        refundingAmountVnd: refundPendingAgg._sum.amountVnd || 0,
        outOfStockCount,
        voucherRedemptionsCount,
        newCustomersCount,
      },
      topProducts: topItems.map((t) => ({
        productId: t.productId,
        name: t.productNameSnapshot,
        quantitySold: t._sum.quantity || 0,
        revenueVnd: t._sum.lineTotalVnd || 0,
      })),
      timeSeries: Array.from(dailyMap.values()),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
