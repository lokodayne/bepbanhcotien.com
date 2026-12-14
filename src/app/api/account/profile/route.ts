import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireSession();
    const userId = session.userId;

    const [orders, paidAggregate, vouchers, rewardAccount, recentNotifications, recentFeedbacks] =
      await Promise.all([
        prisma.order.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 10,
          include: {
            items: true,
            payment: { select: { status: true, method: true } },
          },
        }),
        prisma.order.aggregate({
          where: { userId, paymentStatus: "PAID" },
          _sum: { totalVnd: true },
        }),
        prisma.voucher.findMany({
          where: {
            deletedAt: null,
            isActive: true,
            expiresAt: { gt: new Date() },
            OR: [
              { ownerUserId: userId },
              { ownerUserId: null, isWelcomeGift: false, isSlaCompensation: false },
            ],
          },
          orderBy: { expiresAt: "asc" },
          include: {
            redemptions: { where: { userId }, select: { id: true } },
          },
        }),
        prisma.rewardAccount.findUnique({
          where: { userId },
          include: {
            transactions: { orderBy: { createdAt: "desc" }, take: 10 },
          },
        }),
        prisma.notification.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
        prisma.feedback.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
      ]);

    const totalOrders = await prisma.order.count({ where: { userId } });
    const availableVouchers = vouchers.filter((v) => v.redemptions.length < v.maxUsesPerUser);

    return jsonOk({
      profile: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        phone: session.user.phone,
        avatarUrl: session.user.avatarUrl,
        role: session.user.role,
        createdAt: session.user.createdAt,
        providers: session.user.authAccounts.map((a) => a.provider),
      },
      stats: {
        totalOrders,
        totalSpentVnd: paidAggregate._sum.totalVnd || 0,
        rewardPoints: rewardAccount?.balancePoints || 0,
        activeVouchersCount: availableVouchers.length,
      },
      recentOrders: orders,
      vouchers: availableVouchers,
      rewardTransactions: rewardAccount?.transactions || [],
      recentActivity: recentNotifications,
      recentFeedbacks,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
