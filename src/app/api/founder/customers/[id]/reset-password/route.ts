import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { hashPassword } from "@/lib/security/password";
import { writeAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security/csrf";

export const runtime = "nodejs";

const SAFE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function generateReadableTempPassword(): string {
  let body = "";
  for (let i = 0; i < 6; i++) {
    body += SAFE_ALPHABET[crypto.randomInt(0, SAFE_ALPHABET.length)];
  }
  return `Banh${body}@`;
}

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id } = await context.params;

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.role !== "CUSTOMER" || target.deletedAt) {
      return jsonError("Không tìm thấy tài khoản khách hàng hợp lệ.", 404, "NOT_FOUND");
    }

    const temporaryPassword = generateReadableTempPassword();
    const passwordHash = hashPassword(temporaryPassword);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: target.id },
        data: {
          passwordHash,
          failedLoginAttempts: 0,
          lockedUntil: null,
          mustChangePassword: false,
        },
      });
      await tx.session.updateMany({
        where: { userId: target.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "CUSTOMER_PASSWORD_RESET_BY_ADMIN",
      targetType: "User",
      targetId: target.id,
      after: {
        customerPhone: target.phone,
        customerEmail: target.email,
        revokedOldSessions: true,
      },
      ipAddress: getClientIp(req),
      userAgent: req.headers.get("user-agent"),
    });

    return jsonOk({
      temporaryPassword,
      customer: {
        id: target.id,
        name: target.name,
        phone: target.phone,
        email: target.email,
      },
      message: "Đã đặt lại mật khẩu mới (mã hóa Argon2id) và đăng xuất toàn bộ phiên cũ của khách.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
