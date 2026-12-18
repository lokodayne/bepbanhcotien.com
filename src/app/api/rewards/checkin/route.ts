import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import {
  getCheckInRewardForDay,
  getVietnamDateIso,
  getVietnamYesterdayIso,
} from "@/lib/business/tiencoins";
import { dispatchNotification } from "@/lib/notifications";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const today = getVietnamDateIso();
    const yesterday = getVietnamYesterdayIso();

    const result = await prisma.$transaction(async (tx) => {
      let account = await tx.rewardAccount.findUnique({
        where: { userId: session.userId },
      });
      if (!account) {
        account = await tx.rewardAccount.create({
          data: { userId: session.userId, balancePoints: 0, checkInStreak: 0 },
        });
      }

      if (account.lastCheckInDate === today) {
        return { alreadyCheckedIn: true as const };
      }

      const nextDay =
        account.lastCheckInDate === yesterday && account.checkInStreak < 7
          ? account.checkInStreak + 1
          : 1;

      const reward = getCheckInRewardForDay(nextDay);

      const updated = await tx.rewardAccount.updateMany({
        where: {
          id: account.id,
          OR: [{ lastCheckInDate: null }, { lastCheckInDate: { not: today } }],
        },
        data: {
          balancePoints: { increment: reward.totalCoins },
          checkInStreak: nextDay,
          lastCheckInDate: today,
        },
      });

      if (updated.count === 0) {
        return { alreadyCheckedIn: true as const };
      }

      const reason =
        nextDay === 7
          ? `Điểm danh Ngày 7: +500 TiênCoins & Hộp quà bí ẩn +${reward.giftCoins} TiênCoins`
          : `Điểm danh Ngày ${nextDay}: +${reward.baseCoins} TiênCoins`;

      await tx.rewardTransaction.create({
        data: {
          rewardAccountId: account.id,
          deltaPoints: reward.totalCoins,
          reason,
          createdByUserId: session.userId,
        },
      });

      const refreshed = await tx.rewardAccount.findUniqueOrThrow({
        where: { id: account.id },
      });

      return {
        alreadyCheckedIn: false as const,
        day: nextDay,
        baseCoins: reward.baseCoins,
        giftCoins: reward.giftCoins,
        totalAdded: reward.totalCoins,
        balancePoints: refreshed.balancePoints,
        reason,
      };
    });

    if (result.alreadyCheckedIn) {
      return jsonError("Hôm nay bạn đã điểm danh nhận TiênCoins rồi.", 409, "ALREADY_CHECKED_IN");
    }

    await dispatchNotification({
      userId: session.userId,
      type: "REWARD_UPDATED",
      title:
        result.day === 7
          ? `Mở hộp quà Ngày 7 nhận +${result.totalAdded.toLocaleString("vi-VN")} TiênCoins!`
          : `Điểm danh Ngày ${result.day}: +${result.totalAdded} TiênCoins`,
      body: `Ví TiênCoins của bạn hiện có ${result.balancePoints.toLocaleString("vi-VN")} xu (1 xu = 1đ khi đặt bánh).`,
      linkUrl: "/rewards",
    });

    return jsonOk(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
