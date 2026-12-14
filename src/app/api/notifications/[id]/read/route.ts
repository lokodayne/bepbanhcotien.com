import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { id } = await context.params;
    await prisma.notification.updateMany({
      where: { id, userId: session.userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return jsonOk({ read: true });
  } catch (err) {
    return handleApiError(err);
  }
}
