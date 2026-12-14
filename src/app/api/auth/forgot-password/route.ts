import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { generateOpaqueToken, hashToken } from "@/lib/security/password";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/csrf";
import { sendSystemEmail } from "@/lib/email/mailer";

export const runtime = "nodejs";

const ForgotSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ.").toLowerCase(),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const ip = getClientIp(req);
    const rl = await checkRateLimit(`forgot:${ip}`, 8, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Vui lòng đợi trước khi gửi yêu cầu mới.", 429, "RATE_LIMITED");
    }

    const { email } = ForgotSchema.parse(await req.json());
    const user = await prisma.user.findUnique({ where: { email } });

    if (user && !user.deletedAt && user.status === "ACTIVE") {
      const rawToken = generateOpaqueToken(32);
      await prisma.verificationToken.create({
        data: {
          userId: user.id,
          type: "PASSWORD_RESET",
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
        },
      });
      const appUrl = (process.env.APP_URL?.trim() || req.nextUrl.origin).replace(/\/+$/, "");
      const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
      await sendSystemEmail({
        toEmail: user.email,
        subject: "Đặt lại mật khẩu Bếp Bánh Cô Tiên",
        title: "Yêu cầu đặt lại mật khẩu",
        bodyHtml: `<p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Liên kết có hiệu lực trong 30 phút và chỉ sử dụng được một lần.</p>`,
        textBody: `Đặt lại mật khẩu tại: ${resetUrl}`,
        ctaLabel: "Đặt lại mật khẩu",
        ctaUrl: resetUrl,
      });
    }

    // Enumeration-safe identical response regardless of whether email exists
    return jsonOk({
      message: "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
