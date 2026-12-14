import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { getSmtpMailerConfig, sendSystemEmail } from "@/lib/email/mailer";

export const runtime = "nodejs";

const TestEmailSchema = z.object({
  toEmail: z.string().trim().email("Email nhận không hợp lệ.").optional(),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const body = await req.json().catch(() => ({}));
    const parsed = TestEmailSchema.parse(body);

    const smtp = getSmtpMailerConfig();
    if (!smtp.configured) {
      return jsonError(
        "Zoho Mail SMTP chưa cấu hình đủ SMTP_HOST, SMTP_USER và SMTP_PASS trong .env.",
        400,
        "SMTP_NOT_CONFIGURED"
      );
    }

    const recipient = parsed.toEmail || smtp.smtpUser || session.user.email;
    const result = await sendSystemEmail({
      toEmail: recipient,
      subject: "Kiểm tra kết nối Zoho Mail — Bếp Bánh Cô Tiên",
      title: "Kết nối Zoho Mail SMTP thành công",
      bodyHtml: `<p>Hệ thống <strong>Bếp Bánh Cô Tiên</strong> đã gửi thành công email kiểm tra qua máy chủ <code>${smtp.smtpHost}:${smtp.smtpPort}</code>.</p>`,
      textBody: `Hệ thống Bếp Bánh Cô Tiên đã gửi thành công email kiểm tra qua ${smtp.smtpHost}:${smtp.smtpPort}.`,
    });

    if (!result.sent) {
      return jsonError(
        `Gửi email thất bại: ${result.error || "Vui lòng kiểm tra App Password Zoho Mail và SMTP_HOST/PORT."}`,
        502,
        "SMTP_SEND_FAILED"
      );
    }

    return jsonOk({
      sent: true,
      toEmail: recipient,
      host: smtp.smtpHost,
      outboxId: result.outboxId,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
