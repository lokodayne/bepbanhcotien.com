import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireSession();
    const now = new Date();

    const vouchers = await prisma.voucher.findMany({
      where: {
        deletedAt: null,
        OR: [
          { ownerUserId: session.userId },
          { ownerUserId: null, isWelcomeGift: false, isSlaCompensation: false },
        ],
      },
      include: {
        redemptions: {
          where: { userId: session.userId },
          select: { id: true, orderId: true, discountVnd: true, createdAt: true },
        },
        _count: { select: { redemptions: true } },
      },
      orderBy: [{ isActive: "desc" }, { expiresAt: "asc" }],
    });

    const mapped = vouchers.map((v) => {
      const userUsed = v.redemptions.length;
      const totalUsed = v._count.redemptions;
      const isExpired = v.expiresAt <= now;
      const isStarted = v.startsAt <= now;
      const exhaustedTotal = v.maxTotalUses !== null && totalUsed >= v.maxTotalUses;
      const exhaustedUser = userUsed >= v.maxUsesPerUser;
      const usable = v.isActive && isStarted && !isExpired && !exhaustedTotal && !exhaustedUser;

      return {
        id: v.id,
        code: v.code,
        title: v.title,
        description: v.description,
        discountType: v.discountType,
        discountValue: v.discountValue,
        maxDiscountVnd: v.maxDiscountVnd,
        minOrderVnd: v.minOrderVnd,
        startsAt: v.startsAt,
        expiresAt: v.expiresAt,
        isWelcomeGift: v.isWelcomeGift,
        isSlaCompensation: v.isSlaCompensation,
        usable,
        userUsed,
        maxUsesPerUser: v.maxUsesPerUser,
        statusReason: !v.isActive
          ? "Tạm ngưng"
          : isExpired
          ? "Đã hết hạn"
          : exhaustedUser || exhaustedTotal
          ? "Đã sử dụng"
          : !isStarted
          ? "Chưa bắt đầu"
          : "Có thể sử dụng",
      };
    });

    return jsonOk({ vouchers: mapped });
  } catch (err) {
    return handleApiError(err);
  }
}
