import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await requireRole(FOUNDER_OR_ADMIN);
    const sp = req.nextUrl.searchParams;
    const q = sp.get("q")?.trim();
    const status = sp.get("status");

    const customers = await prisma.user.findMany({
      where: {
        role: "CUSTOMER",
        ...(status && status !== "ALL" ? { status: status as never } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q, mode: "insensitive" } },
                { email: { contains: q, mode: "insensitive" } },
                { phone: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        status: true,
        emailVerifiedAt: true,
        deletedAt: true,
        createdAt: true,
        rewardAccount: { select: { balancePoints: true } },
        _count: { select: { orders: true } },
      },
    });

    return jsonOk({ customers });
  } catch (err) {
    return handleApiError(err);
  }
}
