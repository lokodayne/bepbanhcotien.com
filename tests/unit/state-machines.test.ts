import { describe, expect, it } from "vitest";
import {
  canCustomerCancelOrder,
  canTransitionOrderStatus,
  canTransitionPaymentStatus,
} from "@/lib/business/order-state";

describe("order and payment state machines", () => {
  it("allows valid sequential order transitions and blocks skipping", () => {
    expect(canTransitionOrderStatus("PENDING_CONFIRMATION", "CONFIRMED")).toBe(true);
    expect(canTransitionOrderStatus("PENDING_CONFIRMATION", "DELIVERED")).toBe(false);
    expect(canTransitionOrderStatus("PREPARING", "CANCELLED")).toBe(false);
    expect(canTransitionOrderStatus("OUT_FOR_DELIVERY", "DELIVERED")).toBe(true);
  });

  it("allows customer cancellation only before PREPARING", () => {
    expect(canCustomerCancelOrder("PENDING_CONFIRMATION")).toBe(true);
    expect(canCustomerCancelOrder("CONFIRMED")).toBe(true);
    expect(canCustomerCancelOrder("PREPARING")).toBe(false);
    expect(canCustomerCancelOrder("DELIVERED")).toBe(false);
  });

  it("enforces valid payment state transitions", () => {
    expect(canTransitionPaymentStatus("UNPAID", "AWAITING_VERIFICATION")).toBe(true);
    expect(canTransitionPaymentStatus("AWAITING_VERIFICATION", "PAID")).toBe(true);
    expect(canTransitionPaymentStatus("PAID", "REFUND_PENDING")).toBe(true);
    expect(canTransitionPaymentStatus("REFUND_PENDING", "REFUNDED")).toBe(true);
    expect(canTransitionPaymentStatus("UNPAID", "REFUNDED")).toBe(false);
  });
});
