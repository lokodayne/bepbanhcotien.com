import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { verifyPassword } from "@/lib/security/password";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/csrf";
import { attachSessionCookie, createSession } from "@/lib/security/session";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

function normalizePhone(raw: string): string {
  return raw.replace(/[\s.\-()]/g, "").replace(/^\+84/, "0");
}

const LoginSchema = z
  .object({
    phone: z.string().trim().optional(),
    email: z.string().trim().toLowerCase().optional(),
    password: z.string().min(1, "Vui lòng nhập mật khẩu."),
    rememberMe: z.boolean().optional(),
  })
  .refine((d) => Boolean(d.phone || d.email), {
    message: "Vui lòng nhập số điện thoại.",
    path: ["phone"],
  });

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const ip = getClientIp(req);
    const body = await req.json();
    const parsed = LoginSchema.parse(body);

    const rawIdent = (parsed.phone || parsed.email || "").trim();
    const isEmail = rawIdent.includes("@");
    const ident = isEmail ? rawIdent.toLowerCase() : normalizePhone(rawIdent);

    const rl = await checkRateLimit(`login:${ip}:${ident}`, 12, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError(
        "Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.",
        429,
        "RATE_LIMITED"
      );
    }

    const user = isEmail
      ? await prisma.user.findUnique({ where: { email: ident } })
      : await prisma.user.findFirst({ where: { phone: ident } });
    if (!user || user.deletedAt || !user.passwordHash) {
      return jsonError("Số điện thoại hoặc mật khẩu không đúng.", 401, "INVALID_CREDENTIALS");
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      return jsonError(
        "Tài khoản tạm thời bị khóa do đăng nhập sai nhiều lần.",
        423,
        "ACCOUNT_LOCKED"
      );
    }

    if (user.status !== "ACTIVE") {
      return jsonError("Tài khoản hiện đang bị khóa hoặc tạm ngưng.", 403, "ACCOUNT_DISABLED");
    }

    const valid = verifyPassword(parsed.password, user.passwordHash);
    if (!valid) {
      const nextAttempts = user.failedLoginAttempts + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: nextAttempts,
          lockedUntil: nextAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null,
        },
      });
      return jsonError("Email hoặc mật khẩu không đúng.", 401, "INVALID_CREDENTIALS");
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });

    const { rawToken, expiresAt } = await createSession({
      userId: user.id,
      rememberMe: parsed.rememberMe,
      userAgent: req.headers.get("user-agent"),
      ipAddress: ip,
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: "USER_LOGGED_IN",
      targetType: "User",
      targetId: user.id,
      afterJson: { method: "EMAIL" },
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    return attachSessionCookie(
      jsonOk({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          mustChangePassword: user.mustChangePassword,
        },
      }),
      rawToken,
      expiresAt
    );
  } catch (err) {
    return handleApiError(err);
  }
}
