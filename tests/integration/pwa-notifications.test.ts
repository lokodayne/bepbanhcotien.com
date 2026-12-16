import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/security/password";
import { createSession } from "@/lib/security/session";

let activeCookieValue: string | undefined;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "bbct_session" && activeCookieValue ? { name, value: activeCookieValue } : undefined,
    set: () => {},
    delete: () => {},
  }),
}));

import { POST as createOrder } from "@/app/api/orders/route";
import { POST as claimPayment } from "@/app/api/orders/[orderCode]/payment-claim/route";
import { POST as reportIssue } from "@/app/api/orders/[orderCode]/issues/route";
import { POST as submitFeedback } from "@/app/api/orders/[orderCode]/feedback/route";
import {
  GET as getPushConfig,
  POST as subscribePush,
  DELETE as unsubscribePush,
} from "@/app/api/notifications/push-subscribe/route";

function makeReq(url: string, method: string, body?: unknown): NextRequest {
  return new NextRequest(url, {
    method,
    headers: {
      origin: "http://localhost:3000",
      host: "localhost:3000",
      "content-type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Integration: PWA Push Subscription & All-Case Notifications (Customer + Staff)", () => {
  const custEmail = `notif_cust_${Date.now()}@example.com`;
  const staffEmail = `notif_staff_${Date.now()}@example.com`;
  let custId = "";
  let staffId = "";
  let orderCode = "";
  const testEndpoint = `https://push.example.test/sub/${Date.now()}`;

  beforeAll(async () => {
    const cust = await prisma.user.create({
      data: {
        email: custEmail,
        name: "Khách Thông Báo",
        role: "CUSTOMER",
        emailVerifiedAt: new Date(),
        passwordHash: hashPassword("NotifPass#2026"),
        orderPinHash: hashPassword("246810"),
        customerProfile: { create: {} },
        rewardAccount: { create: { balancePoints: 0 } },
        notificationPreference: { create: { pushEnabled: true } },
      },
    });
    custId = cust.id;
    const sess = await createSession({ userId: cust.id });
    activeCookieValue = sess.rawToken;

    const staff = await prisma.user.create({
      data: {
        email: staffEmail,
        name: "Admin Thông Báo",
        role: "ADMIN",
        emailVerifiedAt: new Date(),
        passwordHash: hashPassword("NotifPass#2026"),
        notificationPreference: { create: { pushEnabled: true } },
      },
    });
    staffId = staff.id;
  });

  afterAll(async () => {
    activeCookieValue = undefined;
    if (orderCode) {
      await prisma.order.deleteMany({ where: { orderCode } });
    }
    await prisma.pushSubscription.deleteMany({ where: { endpoint: testEndpoint } });
    await prisma.notification.deleteMany({ where: { userId: { in: [custId, staffId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [custId, staffId] } } });
    await prisma.$disconnect();
  });

  it("exposes VAPID public key config and persists + deletes PushSubscription", async () => {
    // Ensure VAPID keys from local .env are loaded in test env if not injected
    if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
      const fs = await import("node:fs");
      const raw = fs.readFileSync(".env", "utf8");
      const pub = raw.match(/^VAPID_PUBLIC_KEY="([^"]+)"/m)?.[1];
      const priv = raw.match(/^VAPID_PRIVATE_KEY="([^"]+)"/m)?.[1];
      if (pub) process.env.VAPID_PUBLIC_KEY = pub;
      if (priv) process.env.VAPID_PRIVATE_KEY = priv;
    }

    const cfgRes = await getPushConfig();
    expect(cfgRes.status).toBe(200);
    const cfg = await cfgRes.json();
    expect(cfg.configured).toBe(true);
    expect(typeof cfg.publicKey).toBe("string");
    expect(cfg.publicKey.length).toBeGreaterThan(20);

    const subRes = await subscribePush(
      makeReq("http://localhost:3000/api/notifications/push-subscribe", "POST", {
        endpoint: testEndpoint,
        keys: { p256dh: "p256dh_test_key", auth: "auth_test_key" },
      })
    );
    expect(subRes.status).toBe(200);
    const subRow = await prisma.pushSubscription.findUnique({ where: { endpoint: testEndpoint } });
    expect(subRow?.userId).toBe(custId);

    const unsubRes = await unsubscribePush(
      makeReq("http://localhost:3000/api/notifications/push-subscribe", "DELETE", {
        endpoint: testEndpoint,
      })
    );
    expect(unsubRes.status).toBe(200);
    const afterDel = await prisma.pushSubscription.findUnique({ where: { endpoint: testEndpoint } });
    expect(afterDel).toBeNull();
  });

  it("notifies both Customer and Staff on new order, VietQR claim, issue report, and feedback", async () => {
    const product = await prisma.product.findFirstOrThrow({ where: { slug: "tiramisu" } });
    await prisma.cart.create({
      data: {
        userId: custId,
        items: { create: { productId: product.id, quantity: 1 } },
      },
    });

    const futureDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    // Verify wrong PIN 5 times locks ordering for 15 minutes (423 PIN_LOCKED)
    for (let attempt = 1; attempt <= 5; attempt++) {
      const badRes = await createOrder(
        makeReq("http://localhost:3000/api/orders", "POST", {
          recipientName: "Khách Thông Báo",
          recipientPhone: "0989223122",
          province: "TP. Hồ Chí Minh",
          ward: "Phường Bến Nghé",
          streetAddress: "12 Đồng Khởi",
          requestedDeliveryDate: futureDate,
          requestedDeliverySlot: "14:00 - 16:00",
          orderPin: "000000",
          paymentMethod: "VIETQR",
        })
      );
      if (attempt < 5) {
        expect(badRes.status).toBe(401);
        const badBody = await badRes.json();
        expect(badBody.code).toBe("INVALID_PIN");
      } else {
        expect(badRes.status).toBe(423);
        const lockBody = await badRes.json();
        expect(lockBody.code).toBe("PIN_LOCKED");
      }
    }

    // Unlock in DB to verify valid PIN succeeds and dispatches both customer & staff notifications
    await prisma.user.update({
      where: { id: custId },
      data: { failedPinAttempts: 0, pinLockedUntil: null },
    });

    const orderRes = await createOrder(
      makeReq("http://localhost:3000/api/orders", "POST", {
        recipientName: "Khách Thông Báo",
        recipientPhone: "0989223122",
        province: "TP. Hồ Chí Minh",
        ward: "Phường Bến Nghé",
        streetAddress: "12 Đồng Khởi",
        requestedDeliveryDate: futureDate,
        requestedDeliverySlot: "14:00 - 16:00",
        orderPin: "246810",
        paymentMethod: "VIETQR",
      })
    );
    expect(orderRes.status).toBe(201);
    const created = await orderRes.json();
    orderCode = created.order.orderCode;

    const custOrderNotif = await prisma.notification.findFirst({
      where: { userId: custId, type: "ORDER_PLACED", linkUrl: `/orders/${orderCode}` },
    });
    expect(custOrderNotif).not.toBeNull();

    const staffOrderNotif = await prisma.notification.findFirst({
      where: { userId: staffId, type: "ORDER_PLACED", linkUrl: `/founder/orders/${orderCode}` },
    });
    expect(staffOrderNotif).not.toBeNull();

    const claimRes = await claimPayment(
      makeReq(`http://localhost:3000/api/orders/${orderCode}/payment-claim`, "POST", {}),
      { params: Promise.resolve({ orderCode }) }
    );
    expect(claimRes.status).toBe(200);
    const staffPayNotif = await prisma.notification.findFirst({
      where: {
        userId: staffId,
        type: "PAYMENT_AWAITING_VERIFICATION",
        linkUrl: `/founder/orders/${orderCode}`,
      },
    });
    expect(staffPayNotif).not.toBeNull();

    const issueRes = await reportIssue(
      makeReq(`http://localhost:3000/api/orders/${orderCode}/issues`, "POST", {
        category: "DELIVERY_ISSUE",
        description: "Hộp bánh bị móp nhẹ ở góc khi nhận.",
      }),
      { params: Promise.resolve({ orderCode }) }
    );
    expect(issueRes.status).toBe(201);

    const staffIssueNotif = await prisma.notification.findFirst({
      where: {
        userId: staffId,
        type: "STORE_ANNOUNCEMENT",
        title: { contains: orderCode },
        linkUrl: "/founder/issues",
      },
    });
    expect(staffIssueNotif).not.toBeNull();

    const fbRes = await submitFeedback(
      makeReq(`http://localhost:3000/api/orders/${orderCode}/feedback`, "POST", {
        rating: 5,
        comment: "Bánh ngon và giao đúng giờ.",
      }),
      { params: Promise.resolve({ orderCode }) }
    );
    expect(fbRes.status).toBe(201);

    const staffFbNotif = await prisma.notification.findFirst({
      where: {
        userId: staffId,
        type: "STORE_ANNOUNCEMENT",
        title: { contains: "Đánh giá mới" },
      },
    });
    expect(staffFbNotif).not.toBeNull();
  });
});
