import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireSession();
    const account = await prisma.rewardAccount.findUnique({
      where: { userId: session.userId },
      include: {
        transactions: {
          orderBy: { createdAt: "desc" },
          take: 50,
        },
      },
    });

    return jsonOk({
      balancePoints: account?.balancePoints ?? 0,
      transactions: account?.transactions ?? [],
    });
  } catch (err) {
    return handleApiError(err);
  }
}
