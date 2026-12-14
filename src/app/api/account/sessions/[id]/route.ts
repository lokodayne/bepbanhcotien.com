import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const current = await requireSession();
    const { id } = await context.params;
    if (id === current.id) {
      return jsonError("Hãy dùng nút Đăng xuất để thoát phiên hiện tại.", 400, "CANNOT_REVOKE_CURRENT");
    }

    await prisma.session.updateMany({
      where: { id, userId: current.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return jsonOk({ revoked: true });
  } catch (err) {
    return handleApiError(err);
  }
}
