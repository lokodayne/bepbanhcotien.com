import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { hashPassword, hashToken } from "@/lib/security/password";
import { sendSystemEmail } from "@/lib/email/mailer";
import { writeAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security/csrf";

export const runtime = "nodejs";

const ResetSchema = z.object({
  token: z.string().min(16, "Token đặt lại mật khẩu không hợp lệ."),
  password: z.string().min(8, "Mật khẩu mới tối thiểu 8 ký tự.").max(128),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Mật khẩu nhập lại không khớp.",
  path: ["confirmPassword"],
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const parsed = ResetSchema.parse(await req.json());
    const tokenHash = hashToken(parsed.token);

    const record = await prisma.verificationToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!record || record.type !== "PASSWORD_RESET" || record.usedAt || record.expiresAt < new Date()) {
      return jsonError("Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.", 400, "INVALID_TOKEN");
    }

    const newHash = hashPassword(parsed.password);
    await prisma.$transaction(async (tx) => {
      await tx.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      });
      await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash: newHash,
          mustChangePassword: false,
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      });
      // Revoke all old sessions for security
      await tx.session.updateMany({
        where: { userId: record.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await sendSystemEmail({
      toEmail: record.user.email,
      subject: "Mật khẩu Bếp Bánh Cô Tiên đã được thay đổi",
      title: "Đổi mật khẩu thành công",
      bodyHtml: `<p>Mật khẩu tài khoản của bạn vừa được đặt lại thành công. Tất cả phiên đăng nhập cũ đã được đăng xuất để bảo vệ tài khoản.</p>`,
      textBody: "Mật khẩu tài khoản của bạn đã được thay đổi thành công.",
    });

    await writeAuditLog({
      actorUserId: record.userId,
      action: "PASSWORD_RESET_COMPLETED",
      targetType: "User",
      targetId: record.userId,
      ipAddress: getClientIp(req),
    });

    return jsonOk({ message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại." });
  } catch (err) {
    return handleApiError(err);
  }
}
