import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function getSmtpMailerConfig() {
  const smtpUser = (process.env.SMTP_USER || process.env.ZOHO_MAIL_USER || "").trim();
  const smtpPass = (
    process.env.SMTP_PASS ||
    process.env.ZOHO_MAIL_APP_PASSWORD ||
    process.env.EMAIL_PROVIDER_API_KEY ||
    ""
  ).trim();
  const smtpHost = (
    process.env.SMTP_HOST ||
    (smtpUser ? "smtp.zoho.com" : "")
  ).trim();
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const smtpSecure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === "true"
      : smtpPort === 465;

  // Zoho Mail strictly requires the From address to match the authenticated SMTP_USER account.
  const emailFrom = (
    process.env.EMAIL_FROM?.trim() ||
    (smtpUser ? `Bếp Bánh Cô Tiên <${smtpUser}>` : "Bếp Bánh Cô Tiên <no-reply@localhost>")
  ).trim();

  const isZoho = /zoho/i.test(smtpHost) || /zoho/i.test(smtpUser);
  const configured = Boolean(smtpHost && smtpUser && smtpPass);

  return {
    configured,
    isZoho,
    smtpHost,
    smtpPort,
    smtpSecure,
    smtpUser,
    smtpPass,
    emailFrom,
  };
}

export function renderBrandedEmailHtml(params: {
  title: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:28px 0 8px"><a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#10083F;color:#FFFFFF;text-decoration:none;font-weight:700;padding:12px 26px;border-radius:999px;font-size:15px">${escapeHtml(params.ctaLabel)}</a></p>`
      : "";

  return `<!doctype html>
<html lang="vi">
<body style="margin:0;padding:24px;background:#FFF9F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#252033">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(16,8,63,0.10);border-radius:18px;overflow:hidden">
    <div style="background:#10083F;padding:22px 28px;color:#FFF9F5">
      <table role="presentation" cellspacing="0" cellpadding="0" border="0">
        <tr>
          <td style="padding-right:14px;vertical-align:middle">
            <img src="${escapeHtml(appUrl)}/brand/logo.png" alt="Bếp Bánh Cô Tiên" width="46" height="46" style="display:block;border-radius:50%;background:#FFFFFF" />
          </td>
          <td style="vertical-align:middle">
            <div style="font-family:Georgia,serif;font-size:22px;font-weight:700;letter-spacing:0.3px;line-height:1.15">Bếp Bánh Cô Tiên</div>
            <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#F8C9D0;margin-top:4px">Homemade Flavors</div>
          </td>
        </tr>
      </table>
    </div>
    <div style="padding:28px">
      <h1 style="margin:0 0 14px;font-family:Georgia,serif;font-size:24px;color:#10083F">${escapeHtml(params.title)}</h1>
      <div style="font-size:15px;line-height:1.65;color:#252033">${params.bodyHtml}</div>
      ${ctaBlock}
    </div>
    <div style="background:#FDF2F4;padding:18px 28px;font-size:12.5px;color:#58506B;border-top:1px solid rgba(16,8,63,0.08)">
      <strong>Bếp Bánh Cô Tiên</strong> · Homemade Flavors<br/>
      Hỗ trợ/Zalo: 0989 223122
    </div>
  </div>
</body>
</html>`;
}

export async function sendSystemEmail(params: {
  toEmail: string;
  subject: string;
  title: string;
  bodyHtml: string;
  textBody: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  const htmlBody = renderBrandedEmailHtml({
    title: params.title,
    bodyHtml: params.bodyHtml,
    ctaLabel: params.ctaLabel,
    ctaUrl: params.ctaUrl,
  });

  const outbox = await prisma.emailOutbox.create({
    data: {
      toEmail: params.toEmail,
      subject: params.subject,
      htmlBody,
      textBody: params.textBody,
      status: "QUEUED",
    },
  });

  const cfg = getSmtpMailerConfig();

  if (!cfg.configured) {
    await prisma.emailOutbox.update({
      where: { id: outbox.id },
      data: {
        status: "LOGGED_ONLY",
        errorMessage: "Zoho Mail SMTP chưa được cấu hình đầy đủ (SMTP_HOST, SMTP_USER, SMTP_PASS).",
      },
    });
    return { sent: false, outboxId: outbox.id, reason: "SMTP_NOT_CONFIGURED" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpSecure,
      auth: {
        user: cfg.smtpUser,
        pass: cfg.smtpPass,
      },
    });

    await transporter.sendMail({
      from: cfg.emailFrom,
      to: params.toEmail,
      subject: params.subject,
      html: htmlBody,
      text: params.textBody,
    });

    await prisma.emailOutbox.update({
      where: { id: outbox.id },
      data: { status: "SENT", sentAt: new Date() },
    });
    return { sent: true, outboxId: outbox.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown email error";
    await prisma.emailOutbox.update({
      where: { id: outbox.id },
      data: { status: "FAILED", errorMessage: msg },
    });
    return { sent: false, outboxId: outbox.id, error: msg };
  }
}
