import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_ONLY, requireRole } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const PatchStaffSchema = z.object({
  role: z.enum(["ADMIN", "STAFF"]).optional(),
  status: z.enum(["ACTIVE", "LOCKED"]).optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_ONLY);
    const { id } = await context.params;
    const parsed = PatchStaffSchema.parse(await req.json());

    if (id === session.userId) {
      return jsonError("Không thể tự thay đổi quyền hoặc khóa tài khoản Founder.", 400, "SELF_MODIFICATION_BLOCKED");
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.role === "FOUNDER" || target.role === "CUSTOMER") {
      return jsonError("Không thể chỉnh sửa tài khoản này tại đây.", 403, "FORBIDDEN");
    }

    const updated = await prisma.user.update({
      where: { id },
      data: parsed,
      select: { id: true, email: true, name: true, role: true, status: true },
    });

    if (parsed.status === "LOCKED") {
      await prisma.session.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await writeAuditLog({
      actorUserId: session.userId,
      action: "STAFF_UPDATED",
      targetType: "User",
      targetId: id,
      before: { role: target.role, status: target.status },
      after: parsed,
    });

    return jsonOk({ staff: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
