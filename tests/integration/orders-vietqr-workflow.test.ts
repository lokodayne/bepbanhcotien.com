import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { buildVietQrPayload } from "@/lib/payments/vietqr";
import { POST as webhookPost } from "@/app/api/payments/vietqr/webhook/route";
import { calculateOrderPricing } from "@/lib/business/pricing";
import { canTransitionOrderStatus } from "@/lib/business/order-state";

describe("Integration: Orders, VietQR Webhook Idempotency, Refunds & SLA", () => {
  let customerId = "";
  let orderId = "";
  let orderCode = "";
  let paymentId = "";

  beforeAll(async () => {
    await prisma.$connect();
    const user = await prisma.user.create({
      data: {
        email: `int_order_${Date.now()}@example.com`,
        name: "Order Flow Tester",
        role: "CUSTOMER",
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
        customerProfile: { create: {} },
        rewardAccount: { create: { balancePoints: 0 } },
        notificationPreference: { create: {} },
      },
    });
    customerId = user.id;
  });

  afterAll(async () => {
    if (orderId) {
      await prisma.order.deleteMany({ where: { id: orderId } });
    }
    if (customerId) {
      await prisma.user.deleteMany({ where: { id: customerId } });
    }
    await prisma.$disconnect();
  });

  it("creates order with VietQR payment, rejects invalid webhook, verifies valid webhook idempotently, and awards points", async () => {
    const product = await prisma.product.findFirst({ where: { slug: "tiramisu" } });
    expect(product).not.toBeNull();

    const pricing = calculateOrderPricing({
      items: [{ unitPriceVnd: product!.priceVnd, quantity: 2 }],
      baseShippingFeeVnd: 25000,
      surchargeVnd: 0,
      vatPercent: 0,
      voucher: null,
    });

    orderCode = `BBCT-TEST-${Date.now().toString().slice(-5)}`;
    const transferContent = orderCode.replace(/[^A-Z0-9]/g, "");
    const qrPayload = buildVietQrPayload({
      bankBin: "970436",
      accountNumber: "0000000000",
      amountVnd: pricing.totalVnd,
      transferContent,
    });

    const order = await prisma.order.create({
      data: {
        orderCode,
        userId: customerId,
        status: "PENDING_CONFIRMATION",
        paymentStatus: "UNPAID",
        recipientName: "Nguyễn Test",
        recipientPhone: "0989223122",
        province: "TP. Hồ Chí Minh",
        ward: "Phường Bến Nghé",
        streetAddress: "123 Lê Lợi",
        requestedDeliveryDate: new Date(Date.now() + 86400000),
        requestedDeliverySlot: "14:00 - 16:00",
        subtotalVnd: pricing.subtotalVnd,
        shippingFeeVnd: pricing.shippingFeeVnd,
        totalVnd: pricing.totalVnd,
        items: {
          create: {
            productId: product!.id,
            productNameSnapshot: product!.name,
            productSlugSnapshot: product!.slug,
            unitPriceVndSnapshot: product!.priceVnd,
            quantity: 2,
            lineTotalVnd: product!.priceVnd * 2,
          },
        },
        payment: {
          create: {
            method: "VIETQR",
            status: "UNPAID",
            amountVnd: pricing.totalVnd,
            bankBin: "970436",
            bankAccountNumber: "0000000000",
            bankAccountName: "BEP BANH CO TIEN",
            transferContent,
            qrPayload,
          },
        },
      },
      include: { payment: true },
    });

    orderId = order.id;
    paymentId = order.payment!.id;

    // 1. Invalid HMAC webhook must be rejected
    const payloadObj = {
      externalTxId: `VCB-TX-${Date.now()}`,
      transferContent,
      amountVnd: pricing.totalVnd,
    };
    const rawBody = JSON.stringify(payloadObj);

    const badWebhookReq = new NextRequest("http://localhost:3000/api/payments/vietqr/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "x-vietqr-signature": "bad-sig" },
      body: rawBody,
    });
    const badRes = await webhookPost(badWebhookReq);
    expect(badRes.status).toBe(401);

    // 2. Valid HMAC webhook transitions payment to PAID and awards points
    const secret = process.env.PAYMENT_WEBHOOK_SECRET || "bepbanh_dev_webhook_secret_1f2e3d4c5b6a7980";
    const sig = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

    const okWebhookReq = new NextRequest("http://localhost:3000/api/payments/vietqr/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "x-vietqr-signature": sig },
      body: rawBody,
    });
    const okRes = await webhookPost(okWebhookReq);
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.orderStatus).toBe("CONFIRMED");
    expect(okJson.autoConfirmed).toBe(true);

    const paidPayment = await prisma.payment.findUnique({ where: { id: paymentId } });
    expect(paidPayment?.status).toBe("PAID");

    const confirmedOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { statusHistory: true },
    });
    expect(confirmedOrder?.paymentStatus).toBe("PAID");
    expect(confirmedOrder?.status).toBe("CONFIRMED");
    expect(confirmedOrder?.statusHistory.some((h) => h.toStatus === "CONFIRMED")).toBe(true);

    const rewardAcc = await prisma.rewardAccount.findUnique({ where: { userId: customerId } });
    expect(rewardAcc?.balancePoints).toBe(Math.floor(pricing.totalVnd / 10000));

    // 3. Replay of same externalTxId must be idempotent (no double points)
    const replayReq = new NextRequest("http://localhost:3000/api/payments/vietqr/webhook", {
      method: "POST",
      headers: { "content-type": "application/json", "x-vietqr-signature": sig },
      body: rawBody,
    });
    const replayRes = await webhookPost(replayReq);
    const replayJson = await replayRes.json();
    expect(replayRes.status).toBe(200);
    expect(replayJson.duplicate).toBe(true);

    const rewardAccAfter = await prisma.rewardAccount.findUnique({ where: { userId: customerId } });
    expect(rewardAccAfter?.balancePoints).toBe(rewardAcc?.balancePoints);

    // 4. Verify state machine prevents skipping CONFIRMED -> DELIVERED
    expect(canTransitionOrderStatus("PENDING_CONFIRMATION", "CONFIRMED")).toBe(true);
    expect(canTransitionOrderStatus("PENDING_CONFIRMATION", "DELIVERED")).toBe(false);
  });
});
