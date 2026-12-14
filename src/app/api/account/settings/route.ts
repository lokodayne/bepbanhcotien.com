import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const SettingsSchema = z.object({
  name: z.string().trim().min(2, "Tên tối thiểu 2 ký tự.").max(80).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  language: z.enum(["vi", "en"]).optional(),
  appearance: z.enum(["light", "dark", "system"]).optional(),
  notifications: z
    .object({
      ordersEnabled: z.boolean().optional(),
      paymentsEnabled: z.boolean().optional(),
      vouchersEnabled: z.boolean().optional(),
      rewardsEnabled: z.boolean().optional(),
      storeNewsEnabled: z.boolean().optional(),
      emailEnabled: z.boolean().optional(),
      pushEnabled: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  try {
    const session = await requireSession();
    return jsonOk({
      settings: {
        name: session.user.name,
        email: session.user.email,
        phone: session.user.phone,
        avatarUrl: session.user.avatarUrl,
        createdAt: session.user.createdAt,
        hasPassword: Boolean(session.user.passwordHash),
        providers: session.user.authAccounts.map((a) => a.provider),
        language: session.user.customerProfile?.language || "vi",
        appearance: session.user.customerProfile?.appearance || "system",
        notifications: session.user.notificationPreference || {
          ordersEnabled: true,
          paymentsEnabled: true,
          vouchersEnabled: true,
          rewardsEnabled: true,
          storeNewsEnabled: true,
          emailEnabled: true,
          pushEnabled: false,
        },
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const parsed = SettingsSchema.parse(await req.json());

    await prisma.$transaction(async (tx) => {
      if (parsed.name !== undefined || parsed.phone !== undefined) {
        await tx.user.update({
          where: { id: session.userId },
          data: {
            ...(parsed.name !== undefined ? { name: parsed.name } : {}),
            ...(parsed.phone !== undefined ? { phone: parsed.phone || null } : {}),
          },
        });
      }

      if (parsed.language !== undefined || parsed.appearance !== undefined) {
        await tx.customerProfile.upsert({
          where: { userId: session.userId },
          create: {
            userId: session.userId,
            language: parsed.language || "vi",
            appearance: parsed.appearance || "system",
          },
          update: {
            ...(parsed.language !== undefined ? { language: parsed.language } : {}),
            ...(parsed.appearance !== undefined ? { appearance: parsed.appearance } : {}),
          },
        });
      }

      if (parsed.notifications) {
        await tx.notificationPreference.upsert({
          where: { userId: session.userId },
          create: { userId: session.userId, ...parsed.notifications },
          update: parsed.notifications,
        });
      }
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ACCOUNT_SETTINGS_UPDATED",
      targetType: "User",
      targetId: session.userId,
      afterJson: parsed,
    });

    return jsonOk({ message: "Đã lưu cài đặt tài khoản." });
  } catch (err) {
    return handleApiError(err);
  }
}
