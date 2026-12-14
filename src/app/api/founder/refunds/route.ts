import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireRole(FOUNDER_OR_ADMIN);
    const refunds = await prisma.refund.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        order: { select: { orderCode: true, recipientName: true, recipientPhone: true } },
      },
    });
    return jsonOk({ refunds });
  } catch (err) {
    return handleApiError(err);
  }
}
