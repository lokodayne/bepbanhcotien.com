import { describe, expect, it } from "vitest";
import {
  calculateCancellationRefund,
  calculateOrderPricing,
  calculateVoucherDiscount,
} from "@/lib/business/pricing";

describe("calculateVoucherDiscount", () => {
  it("caps 15% welcome voucher at 45,000đ", () => {
    const discount = calculateVoucherDiscount(400_000, 25_000, {
      discountType: "PERCENT",
      discountValue: 15,
      maxDiscountVnd: 45_000,
      minOrderVnd: 0,
    });
    expect(discount).toBe(45_000);
  });

  it("computes 15% without hitting cap on smaller orders", () => {
    const discount = calculateVoucherDiscount(100_000, 25_000, {
      discountType: "PERCENT",
      discountValue: 15,
      maxDiscountVnd: 45_000,
      minOrderVnd: 0,
    });
    expect(discount).toBe(15_000);
  });

  it("applies free shipping voucher up to shipping fee", () => {
    const discount = calculateVoucherDiscount(80_000, 25_000, {
      discountType: "FREE_SHIPPING",
      discountValue: 100,
      maxDiscountVnd: null,
      minOrderVnd: 0,
    });
    expect(discount).toBe(25_000);
  });

  it("returns 0 when subtotal is below minOrderVnd", () => {
    const discount = calculateVoucherDiscount(50_000, 25_000, {
      discountType: "FIXED_VND",
      discountValue: 20_000,
      maxDiscountVnd: null,
      minOrderVnd: 100_000,
    });
    expect(discount).toBe(0);
  });
});

describe("calculateOrderPricing", () => {
  it("calculates subtotal, shipping, surcharge, VAT, and total accurately", () => {
    const res = calculateOrderPricing({
      items: [
        { unitPriceVnd: 100_000, quantity: 2 },
        { unitPriceVnd: 80_000, quantity: 1 },
      ],
      baseShippingFeeVnd: 25_000,
      surchargeVnd: 5_000,
      vatPercent: 8,
      voucher: {
        discountType: "PERCENT",
        discountValue: 15,
        maxDiscountVnd: 45_000,
        minOrderVnd: 0,
      },
    });
    // subtotal = 280,000; 15% = 42,000 (<45,000)
    // discountedSubtotal = 238,000 + 25,000 + 5,000 = 268,000
    // VAT 8% = 21,440; total = 289,440
    expect(res.subtotalVnd).toBe(280_000);
    expect(res.voucherDiscountVnd).toBe(42_000);
    expect(res.shippingFeeVnd).toBe(25_000);
    expect(res.surchargeVnd).toBe(5_000);
    expect(res.vatVnd).toBe(21_440);
    expect(res.totalVnd).toBe(289_440);
  });

  it("zeroes shipping fee on FREE_SHIPPING voucher", () => {
    const res = calculateOrderPricing({
      items: [{ unitPriceVnd: 90_000, quantity: 1 }],
      baseShippingFeeVnd: 25_000,
      surchargeVnd: 0,
      vatPercent: 0,
      voucher: {
        discountType: "FREE_SHIPPING",
        discountValue: 100,
        maxDiscountVnd: null,
        minOrderVnd: 0,
      },
    });
    expect(res.shippingFeeVnd).toBe(0);
    expect(res.voucherDiscountVnd).toBe(25_000);
    expect(res.totalVnd).toBe(90_000);
  });
});

describe("calculateCancellationRefund", () => {
  it("deducts configured fee for customer cancellation", () => {
    const res = calculateCancellationRefund({
      paidAmountVnd: 150_000,
      configuredCancellationFeeVnd: 20_000,
      isStoreFault: false,
    });
    expect(res).toEqual({ cancellationFeeVnd: 20_000, refundAmountVnd: 130_000 });
  });

  it("charges zero fee when store is at fault", () => {
    const res = calculateCancellationRefund({
      paidAmountVnd: 150_000,
      configuredCancellationFeeVnd: 20_000,
      isStoreFault: true,
    });
    expect(res).toEqual({ cancellationFeeVnd: 0, refundAmountVnd: 150_000 });
  });
});
