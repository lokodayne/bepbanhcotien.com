import crypto from "node:crypto";

export function getVietnamDateIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function getVietnamYesterdayIso(now: Date = new Date()): string {
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  return getVietnamDateIso(yesterday);
}

export function getCheckInRewardForDay(day: number): {
  day: number;
  baseCoins: number;
  giftCoins: number;
  totalCoins: number;
} {
  const normalizedDay = Math.max(1, Math.min(7, day));
  if (normalizedDay === 7) {
    const giftCoins = crypto.randomInt(300, 1501);
    return {
      day: 7,
      baseCoins: 500,
      giftCoins,
      totalCoins: 500 + giftCoins,
    };
  }
  return {
    day: normalizedDay,
    baseCoins: 100,
    giftCoins: 0,
    totalCoins: 100,
  };
}

/**
 * 1 TiênCoin = 1đ. When toggled ON at checkout, uses ALL available coins
 * up to the remaining payable order total.
 */
export function calculateAllInCoinDiscount(
  availableCoins: number,
  payableOrderTotalVnd: number
): number {
  const coins = Math.max(0, Math.floor(availableCoins));
  const payable = Math.max(0, Math.floor(payableOrderTotalVnd));
  return Math.min(coins, payable);
}
