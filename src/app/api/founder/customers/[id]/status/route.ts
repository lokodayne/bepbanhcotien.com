import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const StatusSchema = z.object({
  action: z.enum(["LOCK", "UNLOCK", "BAN", "UNBAN", "SOFT_DELETE"]),
  reason: z.string().trim().min(3).max(300).optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id } = await context.params;
    const parsed = StatusSchema.parse(await req.json());

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.role !== "CUSTOMER") {
      return jsonError("Không tìm thấy tài khoản khách hàng.", 404, "NOT_FOUND");
    }

    const updateData =
      parsed.action === "LOCK"
        ? { status: "LOCKED" as const }
        : parsed.action === "BAN"
        ? { status: "BANNED" as const }
        : parsed.action === "UNLOCK" || parsed.action === "UNBAN"
        ? { status: "ACTIVE" as const, lockedUntil: null, failedLoginAttempts: 0 }
        : { deletedAt: new Date(), status: "LOCKED" as const };

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({ where: { id }, data: updateData });
      if (parsed.action !== "UNLOCK" && parsed.action !== "UNBAN") {
        await tx.session.updateMany({
          where: { userId: id, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
      return u;
    });

    if (parsed.action !== "SOFT_DELETE") {
      const statusLabel =
        parsed.action === "UNLOCK" || parsed.action === "UNBAN"
          ? "Tài khoản của bạn đã được mở khóa"
          : "Trạng thái tài khoản của bạn đã được cập nhật";
      await dispatchNotification({
        userId: id,
        type: "STORE_ANNOUNCEMENT",
        title: statusLabel,
        body: parsed.reason
          ? `Ghi chú từ Bếp Bánh Cô Tiên: ${parsed.reason}`
          : "Liên hệ hotline 0989 223122 nếu bạn cần hỗ trợ thêm.",
        linkUrl: "/account",
        sendEmail: true,
        bypassPreferences: true,
      });
    }

    await writeAuditLog({
      actorUserId: session.userId,
      action: `CUSTOMER_${parsed.action}`,
      targetType: "User",
      targetId: id,
      before: { status: target.status, deletedAt: target.deletedAt },
      after: { status: updated.status, deletedAt: updated.deletedAt, reason: parsed.reason },
    });

    return jsonOk({ customer: { id: updated.id, status: updated.status, deletedAt: updated.deletedAt } });
  } catch (err) {
    return handleApiError(err);
  }
}
