import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { grantWelcomeGiftsOnce } from "@/lib/business/welcome-gifts";
import { hashPassword, hashToken, verifyPassword } from "@/lib/security/password";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as resetPost } from "@/app/api/auth/reset-password/route";
import { POST as linkPost } from "@/app/api/auth/link-account/route";

const TEST_EMAIL = `int_auth_${Date.now()}@example.com`;

describe("Integration: Auth, Instant Registration, Welcome Gifts & Safe Linking", () => {
  let userId = "";

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    if (userId) {
      await prisma.voucher.deleteMany({ where: { ownerUserId: userId } });
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
  });

  it("blocks public registration using FOUNDER_EMAIL", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Fake Founder",
        email: "admin@bepbanhcotien.com",
        password: "Password123!",
        confirmPassword: "Password123!",
        acceptTerms: true,
      }),
    });
    const res = await registerPost(req);
    expect(res.status).toBe(403);
  });

  it("registers active customer immediately and grants exact 2+3 welcome gifts once (idempotent)", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Khách Hàng Test",
        email: TEST_EMAIL,
        password: "Password123!",
        confirmPassword: "Password123!",
        acceptTerms: true,
      }),
    });
    const res = await registerPost(req);
    expect(res.status).toBe(201);

    const user = await prisma.user.findUnique({ where: { email: TEST_EMAIL } });
    expect(user).not.toBeNull();
    userId = user!.id;
    expect(user!.emailVerifiedAt).not.toBeNull();
    expect(verifyPassword("Password123!", user!.passwordHash!)).toBe(true);

    // Exact 2+3 welcome gifts granted immediately on registration
    const ownedVouchers = await prisma.voucher.findMany({ where: { ownerUserId: userId } });
    expect(ownedVouchers.length).toBe(5);
    expect(ownedVouchers.filter((v) => v.discountType === "PERCENT" && v.discountValue === 15 && v.maxDiscountVnd === 45000).length).toBe(2);
    expect(ownedVouchers.filter((v) => v.discountType === "FREE_SHIPPING").length).toBe(3);

    // Idempotency: second call grants 0
    const secondGrant = await grantWelcomeGiftsOnce(userId);
    expect(secondGrant.granted).toBe(false);
    expect(secondGrant.reason).toBe("ALREADY_GRANTED");
  });

  it("revokes all existing sessions when password is reset with single-use token", async () => {
    await prisma.session.create({
      data: {
        userId,
        tokenHash: hashToken("old_session_raw_123"),
        expiresAt: new Date(Date.now() + 3600_000),
      },
    });

    const rawReset = "reset_token_raw_" + Date.now();
    await prisma.verificationToken.create({
      data: {
        userId,
        type: "PASSWORD_RESET",
        tokenHash: hashToken(rawReset),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    const req = new NextRequest("http://localhost:3000/api/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: rawReset,
        password: "NewPassword456!",
        confirmPassword: "NewPassword456!",
      }),
    });
    const res = await resetPost(req);
    expect(res.status).toBe(200);

    const activeSessions = await prisma.session.count({ where: { userId, revokedAt: null } });
    expect(activeSessions).toBe(0);

    const updatedUser = await prisma.user.findUnique({ where: { id: userId } });
    expect(verifyPassword("NewPassword456!", updatedUser!.passwordHash!)).toBe(true);
  });

  it("requires password verification for safe Google account linking without duplicating profile", async () => {
    const rawLink = "link_token_raw_" + Date.now();
    await prisma.pendingAccountLink.create({
      data: {
        userId,
        provider: "GOOGLE",
        providerAccountId: "google-sub-test-999",
        email: TEST_EMAIL,
        tokenHash: hashToken(rawLink),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    // Wrong password rejected
    const badReq = new NextRequest("http://localhost:3000/api/auth/link-account", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: rawLink, password: "WrongPassword" }),
    });
    const badRes = await linkPost(badReq);
    expect(badRes.status).toBe(401);

    // Correct password links Google to same userId
    const okReq = new NextRequest("http://localhost:3000/api/auth/link-account", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token: rawLink, password: "NewPassword456!" }),
    });
    const okRes = await linkPost(okReq);
    expect(okRes.status).toBe(200);

    const accounts = await prisma.authAccount.findMany({ where: { userId } });
    expect(accounts.map((a) => a.provider).sort()).toEqual(["EMAIL", "GOOGLE"]);
    const profiles = await prisma.customerProfile.count({ where: { userId } });
    expect(profiles).toBe(1);
  });
});
