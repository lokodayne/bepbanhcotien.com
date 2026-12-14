import { prisma } from "@/lib/db";

export async function adjustRewardPoints(params: {
  userId: string;
  deltaPoints: number;
  reason: string;
  orderId?: string | null;
  createdByUserId?: string | null;
}) {
  if (!params.reason.trim()) {
    throw new Error("Lý do điều chỉnh điểm thưởng là bắt buộc.");
  }

  return prisma.$transaction(async (tx) => {
    const account = await tx.rewardAccount.upsert({
      where: { userId: params.userId },
      create: { userId: params.userId, balancePoints: 0 },
      update: {},
    });

    const nextBalance = account.balancePoints + params.deltaPoints;
    if (nextBalance < 0) {
      throw new Error("Số dư điểm thưởng không đủ để trừ.");
    }

    const updated = await tx.rewardAccount.update({
      where: { id: account.id },
      data: { balancePoints: nextBalance },
    });

    const transaction = await tx.rewardTransaction.create({
      data: {
        rewardAccountId: account.id,
        deltaPoints: params.deltaPoints,
        reason: params.reason.trim(),
        orderId: params.orderId || null,
        createdByUserId: params.createdByUserId || null,
      },
    });

    return { account: updated, transaction };
  });
}
