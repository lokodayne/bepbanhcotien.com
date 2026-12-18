import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    await requireRole(FOUNDER_OR_ADMIN);
    const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
    const status = req.nextUrl.searchParams.get("status") || "all";

    const where = {
      ...(status === "active" ? { isActive: true } : status === "inactive" ? { isActive: false } : {}),
      ...(q
        ? {
            OR: [
              { code: { contains: q, mode: "insensitive" as const } },
              { title: { contains: q, mode: "insensitive" as const } },
              { description: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [events, totalAll, activeCount] = await Promise.all([
      prisma.shoppingEvent.findMany({
        where,
        orderBy: { sortOrder: "asc" },
      }),
      prisma.shoppingEvent.count(),
      prisma.shoppingEvent.count({ where: { isActive: true } }),
    ]);

    return jsonOk({ events, totalAll, activeCount });
  } catch (err) {
    return handleApiError(err);
  }
}

const PatchEventSchema = z.object({
  id: z.string().optional(),
  isActive: z.boolean().optional(),
  bonusCoins: z.number().int().min(0).max(100000).optional(),
  discountPercent: z.number().int().min(0).max(50).optional(),
  minOrderVnd: z.number().int().min(0).optional(),
  bulkAction: z.enum(["enable_all", "disable_all"]).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const parsed = PatchEventSchema.parse(await req.json());

    if (parsed.bulkAction) {
      const nextActive = parsed.bulkAction === "enable_all";
      await prisma.shoppingEvent.updateMany({
        data: { isActive: nextActive },
      });
      await writeAuditLog({
        actorUserId: session.userId,
        action: nextActive ? "SHOPPING_EVENTS_ENABLED_ALL" : "SHOPPING_EVENTS_DISABLED_ALL",
        targetType: "ShoppingEvent",
        targetId: "bulk",
      });
      return jsonOk({ ok: true, isActive: nextActive });
    }

    if (!parsed.id) {
      return jsonError("Thiếu mã sự kiện.", 400, "MISSING_ID");
    }

    const updated = await prisma.shoppingEvent.update({
      where: { id: parsed.id },
      data: {
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.bonusCoins !== undefined ? { bonusCoins: parsed.bonusCoins } : {}),
        ...(parsed.discountPercent !== undefined ? { discountPercent: parsed.discountPercent } : {}),
        ...(parsed.minOrderVnd !== undefined ? { minOrderVnd: parsed.minOrderVnd } : {}),
      },
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "SHOPPING_EVENT_UPDATED",
      targetType: "ShoppingEvent",
      targetId: updated.id,
      afterJson: {
        code: updated.code,
        isActive: updated.isActive,
        bonusCoins: updated.bonusCoins,
        discountPercent: updated.discountPercent,
      },
    });

    return jsonOk({ event: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
