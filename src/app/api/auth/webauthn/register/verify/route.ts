import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import {
  getWebAuthnRpInfo,
  verifyClientDataJson,
} from "@/lib/security/webauthn";
import { writeAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security/csrf";

export const runtime = "nodejs";

const VerifyRegisterSchema = z.object({
  challenge: z.string().min(16),
  credentialId: z.string().min(8),
  publicKeySpki: z.string().min(16),
  algorithm: z.number().int().default(-7),
  clientDataJSON: z.string().min(16),
  deviceLabel: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const parsed = VerifyRegisterSchema.parse(await req.json());
    const { expectedOrigin } = getWebAuthnRpInfo(req);

    const ch = await prisma.webAuthnChallenge.findUnique({
      where: { challenge: parsed.challenge },
    });
    if (
      !ch ||
      ch.usedAt ||
      ch.purpose !== "REGISTER" ||
      ch.userId !== session.userId ||
      ch.expiresAt < new Date()
    ) {
      return jsonError("Phiên đăng ký Face ID / Touch ID đã hết hạn. Vui lòng thử lại.", 400, "INVALID_CHALLENGE");
    }

    const clientCheck = verifyClientDataJson({
      clientDataJSONB64Url: parsed.clientDataJSON,
      expectedType: "webauthn.create",
      expectedChallenge: parsed.challenge,
      expectedOrigin,
    });
    if (!clientCheck.ok) {
      return jsonError("Xác thực nguồn thiết bị không hợp lệ.", 400, clientCheck.reason || "INVALID_CLIENT_DATA");
    }

    await prisma.$transaction(async (tx) => {
      await tx.webAuthnChallenge.update({
        where: { id: ch.id },
        data: { usedAt: new Date() },
      });

      await tx.webAuthnCredential.upsert({
        where: { credentialId: parsed.credentialId },
        create: {
          userId: session.userId,
          credentialId: parsed.credentialId,
          publicKeySpki: parsed.publicKeySpki,
          algorithm: parsed.algorithm,
          deviceLabel: parsed.deviceLabel || "iPhone / iPad PWA",
        },
        update: {
          userId: session.userId,
          publicKeySpki: parsed.publicKeySpki,
          algorithm: parsed.algorithm,
          deviceLabel: parsed.deviceLabel || "iPhone / iPad PWA",
        },
      });
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "WEBAUTHN_ENROLLED",
      targetType: "User",
      targetId: session.userId,
      afterJson: { deviceLabel: parsed.deviceLabel || "iPhone / iPad PWA" },
      ipAddress: getClientIp(req),
      userAgent: req.headers.get("user-agent"),
    });

    return jsonOk({
      enrolled: true,
      message: "Đã bật Face ID / Touch ID thành công cho ứng dụng PWA trên thiết bị này.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
