import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await requireRole(FOUNDER_OR_ADMIN);
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(100, Math.max(1, Number(req.nextUrl.searchParams.get("limit") || 30)));

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          actor: { select: { id: true, email: true, name: true, role: true } },
        },
      }),
      prisma.auditLog.count(),
    ]);

    return jsonOk({ logs, total, page, limit });
  } catch (err) {
    return handleApiError(err);
  }
}
