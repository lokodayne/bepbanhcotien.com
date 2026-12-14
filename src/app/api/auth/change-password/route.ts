import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import { requireSession } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security/csrf";

export const runtime = "nodejs";

const ChangePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(10, "Mật khẩu mới tối thiểu 10 ký tự.").max(128),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Mật khẩu nhập lại không khớp.",
  path: ["confirmPassword"],
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const parsed = ChangePasswordSchema.parse(await req.json());

    if (session.user.passwordHash) {
      if (!parsed.currentPassword || !verifyPassword(parsed.currentPassword, session.user.passwordHash)) {
        return jsonError("Mật khẩu hiện tại không đúng.", 401, "INVALID_PASSWORD");
      }
    }

    const newHash = hashPassword(parsed.newPassword);
    await prisma.user.update({
      where: { id: session.userId },
      data: { passwordHash: newHash, mustChangePassword: false },
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "PASSWORD_CHANGED",
      targetType: "User",
      targetId: session.userId,
      ipAddress: getClientIp(req),
    });

    return jsonOk({ message: "Đã cập nhật mật khẩu thành công." });
  } catch (err) {
    return handleApiError(err);
  }
}
