import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireRole(FOUNDER_OR_ADMIN);
    const transactions = await prisma.rewardTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        rewardAccount: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });
    return jsonOk({ transactions });
  } catch (err) {
    return handleApiError(err);
  }
}
