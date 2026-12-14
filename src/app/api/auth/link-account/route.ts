import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { hashToken, verifyPassword } from "@/lib/security/password";
import { attachSessionCookie, createSession } from "@/lib/security/session";
import { grantWelcomeGiftsOnce } from "@/lib/business/welcome-gifts";
import { getClientIp } from "@/lib/security/csrf";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const LinkSchema = z.object({
  token: z.string().min(16),
  password: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại để xác minh quyền sở hữu."),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const parsed = LinkSchema.parse(await req.json());
    const tokenHash = hashToken(parsed.token);

    const pending = await prisma.pendingAccountLink.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!pending || pending.usedAt || pending.expiresAt < new Date()) {
      return jsonError("Yêu cầu liên kết tài khoản không hợp lệ hoặc đã hết hạn.", 400, "INVALID_LINK_TOKEN");
    }

    if (!pending.user.passwordHash || !verifyPassword(parsed.password, pending.user.passwordHash)) {
      return jsonError("Mật khẩu xác nhận không đúng.", 401, "INVALID_PASSWORD");
    }

    await prisma.$transaction(async (tx) => {
      await tx.pendingAccountLink.update({
        where: { id: pending.id },
        data: { usedAt: new Date() },
      });

      await tx.authAccount.upsert({
        where: {
          provider_providerAccountId: {
            provider: pending.provider,
            providerAccountId: pending.providerAccountId,
          },
        },
        create: {
          userId: pending.userId,
          provider: pending.provider,
          providerAccountId: pending.providerAccountId,
        },
        update: {},
      });

      if (!pending.user.emailVerifiedAt) {
        await tx.user.update({
          where: { id: pending.userId },
          data: { emailVerifiedAt: new Date() },
        });
      }
    });

    await grantWelcomeGiftsOnce(pending.userId);

    const { rawToken, expiresAt } = await createSession({
      userId: pending.userId,
      rememberMe: true,
      userAgent: req.headers.get("user-agent"),
      ipAddress: getClientIp(req),
    });

    await writeAuditLog({
      actorUserId: pending.userId,
      action: "ACCOUNT_LINKED_GOOGLE",
      targetType: "User",
      targetId: pending.userId,
      ipAddress: getClientIp(req),
    });

    return attachSessionCookie(
      jsonOk({ message: "Đã liên kết tài khoản Google thành công!" }),
      rawToken,
      expiresAt
    );
  } catch (err) {
    return handleApiError(err);
  }
}
