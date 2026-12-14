import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const current = await requireSession();
    const res = await prisma.session.updateMany({
      where: {
        userId: current.userId,
        id: { not: current.id },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    await writeAuditLog({
      actorUserId: current.userId,
      action: "LOGOUT_OTHER_SESSIONS",
      targetType: "User",
      targetId: current.userId,
      afterJson: { revokedCount: res.count },
    });

    return jsonOk({ revokedCount: res.count });
  } catch (err) {
    return handleApiError(err);
  }
}
