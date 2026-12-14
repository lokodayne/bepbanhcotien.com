import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    const current = await requireSession();
    const sessions = await prisma.session.findMany({
      where: {
        userId: current.userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        userAgent: true,
        ipAddress: true,
        rememberMe: true,
        createdAt: true,
        expiresAt: true,
      },
    });

    return jsonOk({
      sessions: sessions.map((s) => ({
        ...s,
        isCurrent: s.id === current.id,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
