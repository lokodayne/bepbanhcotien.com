import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET() {
  try {
    const events = await prisma.shoppingEvent.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });
    return jsonOk({ events });
  } catch (err) {
    return handleApiError(err);
  }
}
