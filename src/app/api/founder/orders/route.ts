import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { BACKOFFICE_ROLES, requireRole } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await requireRole(BACKOFFICE_ROLES);
    const sp = req.nextUrl.searchParams;
    const status = sp.get("status");
    const q = sp.get("q")?.trim();
    const page = Math.max(1, Number(sp.get("page") || 1));
    const limit = Math.min(50, Math.max(1, Number(sp.get("limit") || 20)));

    const where = {
      ...(status && status !== "ALL" ? { status: status as never } : {}),
      ...(q
        ? {
            OR: [
              { orderCode: { contains: q, mode: "insensitive" as const } },
              { recipientName: { contains: q, mode: "insensitive" as const } },
              { recipientPhone: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: true,
          payment: true,
        },
      }),
      prisma.order.count({ where }),
    ]);

    return jsonOk({ orders, total, page, limit });
  } catch (err) {
    return handleApiError(err);
  }
}
