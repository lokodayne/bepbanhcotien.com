import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    await prisma.notification.updateMany({
      where: { userId: session.userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return jsonOk({ readAll: true });
  } catch (err) {
    return handleApiError(err);
  }
}
