import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { dispatchNotification } from "@/lib/notifications";

function makeGiftCode(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function grantWelcomeGiftsOnce(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    return { granted: false, reason: "USER_NOT_FOUND" };
  }

  const settings = await prisma.storeSettings.findUnique({ where: { id: "default" } });
  const daysValid = settings?.welcomeVoucherDays ?? 30;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + daysValid * 24 * 60 * 60 * 1000);

  try {
    const vouchers = await prisma.$transaction(async (tx) => {
      // Unique constraint on WelcomeGiftGrant.userId guarantees idempotency under concurrency
      await tx.welcomeGiftGrant.create({
        data: { userId },
      });

      const created = [];
      for (let i = 1; i <= 2; i++) {
        created.push(
          await tx.voucher.create({
            data: {
              code: makeGiftCode("WELCOME15"),
              title: "Quà chào mừng: Giảm 15% (tối đa 45.000đ)",
              description: "Quà tặng khách hàng mới tại Bếp Bánh Cô Tiên. Dùng 1 lần.",
              discountType: "PERCENT",
              discountValue: 15,
              maxDiscountVnd: 45000,
              minOrderVnd: 0,
              maxTotalUses: 1,
              maxUsesPerUser: 1,
              startsAt: now,
              expiresAt,
              isActive: true,
              isWelcomeGift: true,
              ownerUserId: userId,
            },
          })
        );
      }

      for (let i = 1; i <= 3; i++) {
        created.push(
          await tx.voucher.create({
            data: {
              code: makeGiftCode("FREESHIP"),
              title: "Quà chào mừng: Miễn phí giao hàng",
              description: "Miễn phí vận chuyển cho đơn hàng tại Bếp Bánh Cô Tiên. Dùng 1 lần.",
              discountType: "FREE_SHIPPING",
              discountValue: 100,
              maxDiscountVnd: null,
              minOrderVnd: 0,
              maxTotalUses: 1,
              maxUsesPerUser: 1,
              startsAt: now,
              expiresAt,
              isActive: true,
              isWelcomeGift: true,
              ownerUserId: userId,
            },
          })
        );
      }

      return created;
    });

    await dispatchNotification({
      userId,
      type: "VOUCHER_GRANTED",
      title: "Quà tặng chào mừng đã sẵn sàng!",
      body: "Bạn nhận được 2 mã giảm 15% (tối đa 45.000đ) và 3 mã miễn phí giao hàng.",
      linkUrl: "/vouchers",
    });

    return { granted: true, count: vouchers.length };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { granted: false, reason: "ALREADY_GRANTED" };
    }
    throw err;
  }
}
