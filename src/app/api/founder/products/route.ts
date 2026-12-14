import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { BACKOFFICE_ROLES, requireRole } from "@/lib/security/rbac";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireRole(BACKOFFICE_ROLES);
    const products = await prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: { sortOrder: "asc" },
      include: {
        category: true,
        inventory: true,
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }] },
        imageVersions: { orderBy: { createdAt: "desc" }, take: 10 },
      },
    });
    return jsonOk({ products });
  } catch (err) {
    return handleApiError(err);
  }
}
