import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { writeAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security/csrf";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await requireSession();
    const credentials = await prisma.webAuthnCredential.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        deviceLabel: true,
        createdAt: true,
        lastUsedAt: true,
      },
    });
    return jsonOk({ credentials });
  } catch (err) {
    return handleApiError(err);
  }
}

const DeleteSchema = z.object({
  id: z.string().min(1),
});

export async function DELETE(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const parsed = DeleteSchema.parse(await req.json());

    const existing = await prisma.webAuthnCredential.findFirst({
      where: { id: parsed.id, userId: session.userId },
    });
    if (!existing) {
      return jsonError("Không tìm thấy Passkey cần xóa.", 404, "PASSKEY_NOT_FOUND");
    }

    await prisma.webAuthnCredential.delete({ where: { id: existing.id } });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "WEBAUTHN_REMOVED",
      targetType: "User",
      targetId: session.userId,
      beforeJson: { deviceLabel: existing.deviceLabel },
      ipAddress: getClientIp(req),
      userAgent: req.headers.get("user-agent"),
    });

    return jsonOk({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
