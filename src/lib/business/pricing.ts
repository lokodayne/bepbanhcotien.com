import { VoucherDiscountType } from "@prisma/client";

export interface PricingLineItem {
  unitPriceVnd: number;
  quantity: number;
}

export interface VoucherCandidate {
  discountType: VoucherDiscountType;
  discountValue: number;
  maxDiscountVnd: number | null;
  minOrderVnd: number;
}

export interface PricingResult {
  subtotalVnd: number;
  voucherDiscountVnd: number;
  shippingFeeVnd: number;
  surchargeVnd: number;
  vatVnd: number;
  totalVnd: number;
}

export function calculateVoucherDiscount(
  subtotalVnd: number,
  shippingFeeVnd: number,
  voucher: VoucherCandidate | null
): number {
  if (!voucher) return 0;
  if (subtotalVnd < voucher.minOrderVnd) return 0;

  if (voucher.discountType === "FREE_SHIPPING") {
    const cap = voucher.maxDiscountVnd ?? shippingFeeVnd;
    return Math.min(shippingFeeVnd, cap);
  }

  if (voucher.discountType === "PERCENT") {
    const raw = Math.floor((subtotalVnd * voucher.discountValue) / 100);
    const capped = voucher.maxDiscountVnd !== null ? Math.min(raw, voucher.maxDiscountVnd) : raw;
    return Math.min(subtotalVnd, Math.max(0, capped));
  }

  if (voucher.discountType === "FIXED_VND") {
    return Math.min(subtotalVnd, Math.max(0, voucher.discountValue));
  }

  return 0;
}

export function calculateOrderPricing(params: {
  items: PricingLineItem[];
  baseShippingFeeVnd: number;
  surchargeVnd: number;
  vatPercent: number;
  voucher: VoucherCandidate | null;
}): PricingResult {
  const subtotalVnd = params.items.reduce(
    (sum, item) => sum + Math.max(0, item.unitPriceVnd) * Math.max(0, item.quantity),
    0
  );

  const baseShipping = Math.max(0, params.baseShippingFeeVnd);
  const surchargeVnd = Math.max(0, params.surchargeVnd);

  let voucherDiscountVnd = 0;
  let effectiveShipping = baseShipping;

  if (params.voucher && subtotalVnd >= params.voucher.minOrderVnd) {
    if (params.voucher.discountType === "FREE_SHIPPING") {
      const freeAmount = calculateVoucherDiscount(subtotalVnd, baseShipping, params.voucher);
      effectiveShipping = Math.max(0, baseShipping - freeAmount);
      voucherDiscountVnd = freeAmount;
    } else {
      voucherDiscountVnd = calculateVoucherDiscount(subtotalVnd, baseShipping, params.voucher);
    }
  }

  const discountedSubtotal =
    params.voucher?.discountType === "FREE_SHIPPING"
      ? subtotalVnd
      : Math.max(0, subtotalVnd - voucherDiscountVnd);

  const taxableBase = discountedSubtotal + effectiveShipping + surchargeVnd;
  const vatVnd =
    params.vatPercent > 0 ? Math.round((taxableBase * params.vatPercent) / 100) : 0;

  const totalVnd = Math.max(0, taxableBase + vatVnd);

  return {
    subtotalVnd,
    voucherDiscountVnd,
    shippingFeeVnd: effectiveShipping,
    surchargeVnd,
    vatVnd,
    totalVnd,
  };
}

export function calculateCancellationRefund(params: {
  paidAmountVnd: number;
  configuredCancellationFeeVnd: number;
  isStoreFault: boolean;
}): { cancellationFeeVnd: number; refundAmountVnd: number } {
  if (params.paidAmountVnd <= 0) {
    return { cancellationFeeVnd: 0, refundAmountVnd: 0 };
  }
  const fee = params.isStoreFault
    ? 0
    : Math.min(params.paidAmountVnd, Math.max(0, params.configuredCancellationFeeVnd));
  return {
    cancellationFeeVnd: fee,
    refundAmountVnd: Math.max(0, params.paidAmountVnd - fee),
  };
}
