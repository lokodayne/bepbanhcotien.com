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

function normalizePhone(raw: string): string {
  const digits = raw.replace(/[\s.\-()]/g, "").replace(/^\+84/, "0");
  return digits;
}

const RegisterSchema = z
  .object({
    name: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(80),
    phone: z
      .string()
      .trim()
      .transform(normalizePhone)
      .refine((v) => /^0[35789]\d{8}$/.test(v), "Số điện thoại Việt Nam không hợp lệ (10 số, bắt đầu bằng 03/05/07/08/09).")
      .optional(),
    email: z.string().trim().email("Email không hợp lệ.").toLowerCase().optional(),
    password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự.").max(128),
    confirmPassword: z.string(),
    orderPin: z
      .string()
      .regex(/^\d{6}$/, "Mã PIN đặt hàng phải gồm đúng 6 chữ số.")
      .optional(),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "Vui lòng đồng ý điều khoản sử dụng." }),
    }),
  })
  .refine((d) => Boolean(d.phone || d.email), {
    message: "Vui lòng nhập số điện thoại.",
    path: ["phone"],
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

    const effectiveEmail = parsed.email || `${parsed.phone}@phone.bepbanhcotien.local`;
    const founderEmail = (process.env.FOUNDER_EMAIL || "admin@bepbanhcotien.com")
      .trim()
      .toLowerCase();
    if (effectiveEmail === founderEmail) {
      return jsonError("Tài khoản này không thể đăng ký công khai.", 403, "FORBIDDEN_EMAIL");
    }

    if (parsed.phone) {
      const existingPhone = await prisma.user.findFirst({ where: { phone: parsed.phone } });
      if (existingPhone) {
        return jsonError(
          "Số điện thoại này đã được đăng ký. Vui lòng đăng nhập.",
          409,
          "PHONE_EXISTS"
        );
      }
    }

    const existing = await prisma.user.findUnique({ where: { email: effectiveEmail } });
    if (existing) {
      return jsonError(
        "Tài khoản này đã tồn tại. Vui lòng đăng nhập.",
        409,
        "EMAIL_EXISTS"
      );
    }

    const passwordHash = hashPassword(parsed.password);
    const orderPinHash = parsed.orderPin ? hashPassword(parsed.orderPin) : null;
    const now = new Date();

    const user = await prisma.user.create({
      data: {
        email: effectiveEmail,
        phone: parsed.phone || null,
        name: parsed.name,
        role: "CUSTOMER",
        status: "ACTIVE",
        passwordHash,
        orderPinHash,
        emailVerifiedAt: now,
      },
    });

    await prisma.authAccount.create({
      data: { userId: user.id, provider: "EMAIL", providerAccountId: parsed.phone || effectiveEmail },
    });
    await prisma.customerProfile.create({ data: { userId: user.id, appearance: "light" } });
    await prisma.rewardAccount.create({ data: { userId: user.id, balancePoints: 0 } });
    await prisma.notificationPreference.create({ data: { userId: user.id } });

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
