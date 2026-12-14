import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET() {
  try {
    const categories = await prisma.productCategory.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: "asc" },
    });
    return jsonOk({ categories });
  } catch (err) {
    return handleApiError(err);
  }
}
