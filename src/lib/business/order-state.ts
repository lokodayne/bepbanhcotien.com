import { OrderStatus, PaymentStatus } from "@prisma/client";

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_CONFIRMATION: ["CONFIRMED", "REJECTED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED", "REJECTED"],
  PREPARING: ["READY_FOR_DELIVERY"],
  READY_FOR_DELIVERY: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  REJECTED: [],
  CANCELLED: [],
};

const ALLOWED_PAYMENT_TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  UNPAID: ["AWAITING_VERIFICATION", "PAID", "PAYMENT_FAILED"],
  AWAITING_VERIFICATION: ["PAID", "PAYMENT_FAILED", "UNPAID"],
  PAID: ["REFUND_PENDING"],
  PAYMENT_FAILED: ["AWAITING_VERIFICATION", "PAID"],
  REFUND_PENDING: ["REFUNDED"],
  REFUNDED: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canTransitionPaymentStatus(from: PaymentStatus, to: PaymentStatus): boolean {
  return ALLOWED_PAYMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canCustomerCancelOrder(status: OrderStatus): boolean {
  return status === "PENDING_CONFIRMATION" || status === "CONFIRMED";
}

export function getNextAdminTransitions(status: OrderStatus): OrderStatus[] {
  return ALLOWED_ORDER_TRANSITIONS[status] ?? [];
}
