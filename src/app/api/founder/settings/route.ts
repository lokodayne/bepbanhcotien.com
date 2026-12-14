import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { getBankNameFromBin, getVietQrBankConfig } from "@/lib/payments/vietqr";
import { getSmtpMailerConfig } from "@/lib/email/mailer";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const SettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(100).optional(),
  slogan: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(8).max(20).optional(),
  email: z.string().trim().email().optional(),
  address: z.string().trim().max(300).nullable().optional(),
  vatPercent: z.number().int().min(0).max(30).optional(),
  cancellationFeeVnd: z.number().int().min(0).max(500000).optional(),
  welcomeVoucherDays: z.number().int().min(1).max(365).optional(),
  slaCompensationDays: z.number().int().min(1).max(365).optional(),
  pointsPer10kVnd: z.number().int().min(0).max(100).optional(),
  cutoffTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  nextDayStartTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  baseShippingFeeVnd: z.number().int().min(0).max(500000).optional(),
  surchargeVnd: z.number().int().min(0).max(500000).optional(),
  slaGraceMinutes: z.number().int().min(0).max(240).optional(),
  deliverySlots: z.array(z.string().min(3).max(40)).min(1).optional(),
});

export async function GET(req: NextRequest) {
  try {
    await requireRole(FOUNDER_OR_ADMIN);
    const [store, delivery] = await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: "default" } }),
      prisma.deliveryConfiguration.findUnique({ where: { id: "default" } }),
    ]);

    const bank = getVietQrBankConfig();
    const smtp = getSmtpMailerConfig();
    const appOrigin = (process.env.APP_URL?.trim() || req.nextUrl.origin).replace(/\/+$/, "");

    return jsonOk({
      store,
      delivery,
      vietqr: {
        provider: bank.provider,
        bankBin: bank.bankBin || "Chưa cấu hình",
        bankName: getBankNameFromBin(bank.bankBin),
        bankAccountName: bank.bankAccountName || "Chưa cấu hình",
        bankAccountNumberMasked: bank.bankAccountNumber
          ? `****${bank.bankAccountNumber.slice(-4)}`
          : "Chưa cấu hình trong .env",
        isBankConfigured: bank.isBankConfigured,
        isVietQrApiConfigured: bank.isVietQrApiConfigured,
        webhookUrl: `${appOrigin}/api/payments/vietqr/webhook`,
        webhookSecretConfigured: Boolean(process.env.PAYMENT_WEBHOOK_SECRET?.trim()),
      },
      integrations: {
        appOrigin,
        googleOAuthConfigured: Boolean(
          process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
        ),
        googleRedirectUri: `${appOrigin}/api/auth/google/callback`,
        smtpConfigured: smtp.configured,
        smtpHost: smtp.smtpHost || "smtp.zoho.com (chưa cấu hình)",
        smtpPort: smtp.smtpPort,
        smtpUserMasked: smtp.smtpUser || "Chưa cấu hình trong .env",
        isZohoMail: smtp.isZoho,
        vapidConfigured: Boolean(
          process.env.VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim()
        ),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const parsed = SettingsSchema.parse(await req.json());

    await prisma.$transaction(async (tx) => {
      await tx.storeSettings.update({
        where: { id: "default" },
        data: {
          ...(parsed.storeName !== undefined ? { storeName: parsed.storeName } : {}),
          ...(parsed.slogan !== undefined ? { slogan: parsed.slogan } : {}),
          ...(parsed.phone !== undefined ? { phone: parsed.phone } : {}),
          ...(parsed.email !== undefined ? { email: parsed.email } : {}),
          ...(parsed.address !== undefined ? { address: parsed.address } : {}),
          ...(parsed.vatPercent !== undefined ? { vatPercent: parsed.vatPercent } : {}),
          ...(parsed.cancellationFeeVnd !== undefined ? { cancellationFeeVnd: parsed.cancellationFeeVnd } : {}),
          ...(parsed.welcomeVoucherDays !== undefined ? { welcomeVoucherDays: parsed.welcomeVoucherDays } : {}),
          ...(parsed.slaCompensationDays !== undefined ? { slaCompensationDays: parsed.slaCompensationDays } : {}),
          ...(parsed.pointsPer10kVnd !== undefined ? { pointsPer10kVnd: parsed.pointsPer10kVnd } : {}),
        },
      });

      await tx.deliveryConfiguration.update({
        where: { id: "default" },
        data: {
          ...(parsed.cutoffTime !== undefined ? { cutoffTime: parsed.cutoffTime } : {}),
          ...(parsed.nextDayStartTime !== undefined ? { nextDayStartTime: parsed.nextDayStartTime } : {}),
          ...(parsed.baseShippingFeeVnd !== undefined ? { baseShippingFeeVnd: parsed.baseShippingFeeVnd } : {}),
          ...(parsed.surchargeVnd !== undefined ? { surchargeVnd: parsed.surchargeVnd } : {}),
          ...(parsed.slaGraceMinutes !== undefined ? { slaGraceMinutes: parsed.slaGraceMinutes } : {}),
          ...(parsed.deliverySlots !== undefined ? { deliverySlotsJson: parsed.deliverySlots } : {}),
        },
      });
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "STORE_SETTINGS_UPDATED",
      targetType: "StoreSettings",
      targetId: "default",
      afterJson: parsed,
    });

    return jsonOk({ message: "Đã lưu cấu hình cửa hàng." });
  } catch (err) {
    return handleApiError(err);
  }
}
