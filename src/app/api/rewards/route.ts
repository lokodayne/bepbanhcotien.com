import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { getVietnamDateIso, getVietnamYesterdayIso } from "@/lib/business/tiencoins";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireSession();
    const today = getVietnamDateIso();
    const yesterday = getVietnamYesterdayIso();

    const [account, activeEvents] = await Promise.all([
      prisma.rewardAccount.findUnique({
        where: { userId: session.userId },
        include: {
          transactions: {
            orderBy: { createdAt: "desc" },
            take: 30,
          },
        },
      }),
      prisma.shoppingEvent.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
        take: 10,
      }),
    ]);

    const rawStreak = account?.checkInStreak ?? 0;
    const lastDate = account?.lastCheckInDate ?? null;
    const checkedInToday = lastDate === today;

    let effectiveStreak = rawStreak;
    if (!checkedInToday && lastDate !== yesterday) {
      effectiveStreak = 0;
    }

    const nextDay = checkedInToday
      ? rawStreak
      : effectiveStreak >= 7
        ? 1
        : effectiveStreak + 1;

    return jsonOk({
      balancePoints: account?.balancePoints ?? 0,
      checkInStreak: effectiveStreak,
      lastCheckInDate: lastDate,
      checkedInToday,
      nextDay,
      today,
      transactions: account?.transactions ?? [],
      activeEvents,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
