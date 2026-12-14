import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { hashPassword } from "@/lib/security/password";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/csrf";
import { attachSessionCookie, createSession } from "@/lib/security/session";
import { grantWelcomeGiftsOnce } from "@/lib/business/welcome-gifts";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const RegisterSchema = z
  .object({
    name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(80),
    email: z.string().trim().email("Email không hợp lệ.").toLowerCase(),
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự.").max(128),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "Vui lòng đồng ý điều khoản sử dụng." }),
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Mật khẩu nhập lại không khớp.",
    path: ["confirmPassword"],
  });

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const ip = getClientIp(req);
    const rl = await checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError(
        "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.",
        429,
        "RATE_LIMITED"
      );
    }

    const body = await req.json();
    const parsed = RegisterSchema.parse(body);

    const founderEmail = (process.env.FOUNDER_EMAIL || "admin@bepbanhcotien.com")
      .trim()
      .toLowerCase();
    if (parsed.email === founderEmail) {
      return jsonError("Email này không thể đăng ký công khai.", 403, "FORBIDDEN_EMAIL");
    }

    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) {
      return jsonError(
        "Email này đã được sử dụng. Vui lòng đăng nhập hoặc dùng email khác.",
        409,
        "EMAIL_EXISTS"
      );
    }

    const passwordHash = hashPassword(parsed.password);
    const now = new Date();

    const user = await prisma.user.create({
      data: {
        email: parsed.email,
        name: parsed.name,
        role: "CUSTOMER",
        status: "ACTIVE",
        passwordHash,
        emailVerifiedAt: now,
        authAccounts: {
          create: { provider: "EMAIL", providerAccountId: parsed.email },
        },
        customerProfile: { create: { appearance: "light" } },
        rewardAccount: { create: { balancePoints: 0 } },
        notificationPreference: { create: {} },
      },
    });

    const giftResult = await grantWelcomeGiftsOnce(user.id);

    const { rawToken, expiresAt } = await createSession({
      userId: user.id,
      rememberMe: true,
      userAgent: req.headers.get("user-agent"),
      ipAddress: ip,
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: "CUSTOMER_REGISTERED",
      targetType: "User",
      targetId: user.id,
      afterJson: { email: user.email, welcomeGiftsGranted: giftResult.granted },
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    return attachSessionCookie(
      jsonOk(
        {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
          },
          welcomeGiftsGranted: giftResult.granted,
          message:
            "Đăng ký thành công! Bạn đã được đăng nhập và tặng ngay 5 mã giảm giá chào mừng.",
        },
        201
      ),
      rawToken,
      expiresAt
    );
  } catch (err) {
    return handleApiError(err);
  }
}
