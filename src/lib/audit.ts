import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export async function writeAuditLog(params: {
  actorUserId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  before?: unknown;
  after?: unknown;
  beforeJson?: unknown;
  afterJson?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  try {
    const beforeVal = params.before ?? params.beforeJson;
    const afterVal = params.after ?? params.afterJson;
    await prisma.auditLog.create({
      data: {
        actorUserId: params.actorUserId || null,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId,
        beforeJson: beforeVal !== undefined ? (beforeVal as Prisma.InputJsonValue) : Prisma.JsonNull,
        afterJson: afterVal !== undefined ? (afterVal as Prisma.InputJsonValue) : Prisma.JsonNull,
        ipAddress: params.ipAddress?.slice(0, 64) || null,
        userAgent: params.userAgent?.slice(0, 300) || null,
      },
    });
  } catch (err) {
    console.error("[audit] Failed to write audit log:", err);
  }
}
