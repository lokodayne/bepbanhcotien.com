import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { BACKOFFICE_ROLES, requireRole } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireRole(BACKOFFICE_ROLES);
    const [issues, feedbacks] = await Promise.all([
      prisma.issueReport.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { orderCode: true } },
          user: { select: { name: true, email: true } },
          history: { orderBy: { createdAt: "asc" } },
        },
      }),
      prisma.feedback.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { orderCode: true } },
          user: { select: { name: true, email: true } },
        },
      }),
    ]);
    return jsonOk({ issues, feedbacks });
  } catch (err) {
    return handleApiError(err);
  }
}
