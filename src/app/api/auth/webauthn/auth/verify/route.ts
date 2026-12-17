import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { attachSessionCookie, createSession, getCurrentSession } from "@/lib/security/session";
import {
  getWebAuthnRpInfo,
  issueBiometricOrderToken,
  parseAuthenticatorData,
  verifyClientDataJson,
  verifyRpIdHash,
  verifyWebAuthnAssertionSignature,
} from "@/lib/security/webauthn";
import { getClientIp } from "@/lib/security/csrf";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const VerifyAuthSchema = z.object({
  purpose: z.enum(["LOGIN", "ORDER"]),
  challenge: z.string().min(16),
  credentialId: z.string().min(8),
  clientDataJSON: z.string().min(16),
  authenticatorData: z.string().min(16),
  signature: z.string().min(16),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const parsed = VerifyAuthSchema.parse(await req.json());
    const { rpId, expectedOrigin } = getWebAuthnRpInfo(req);

    const ch = await prisma.webAuthnChallenge.findUnique({
      where: { challenge: parsed.challenge },
    });
    if (!ch || ch.usedAt || ch.purpose !== parsed.purpose || ch.expiresAt < new Date()) {
      return jsonError("Phiên xác thực Face ID / Touch ID đã hết hạn.", 400, "INVALID_CHALLENGE");
    }

    const cred = await prisma.webAuthnCredential.findUnique({
      where: { credentialId: parsed.credentialId },
      include: { user: true },
    });
    if (!cred || cred.user.deletedAt || cred.user.status !== "ACTIVE") {
      return jsonError("Không tìm thấy khóa Face ID / Touch ID hợp lệ.", 401, "INVALID_CREDENTIAL");
    }

    if (parsed.purpose === "ORDER") {
      const session = await getCurrentSession();
      if (!session || session.userId !== cred.userId) {
        return jsonError("Khóa sinh trắc học không khớp với tài khoản hiện tại.", 403, "FORBIDDEN");
      }
    }

    const clientCheck = verifyClientDataJson({
      clientDataJSONB64Url: parsed.clientDataJSON,
      expectedType: "webauthn.get",
      expectedChallenge: parsed.challenge,
      expectedOrigin,
    });
    if (!clientCheck.ok) {
      return jsonError("Dữ liệu xác thực không hợp lệ.", 401, clientCheck.reason || "INVALID_CLIENT_DATA");
    }

    const authData = parseAuthenticatorData(parsed.authenticatorData);
    if (!verifyRpIdHash(authData.rpIdHash, rpId)) {
      return jsonError("Tên miền xác thực không khớp.", 401, "RP_ID_MISMATCH");
    }
    if (!authData.userPresent || !authData.userVerified) {
      return jsonError("Thiết bị chưa hoàn tất xác thực Face ID / Touch ID.", 401, "UV_REQUIRED");
    }

    const sigOk = verifyWebAuthnAssertionSignature({
      publicKeySpkiB64: cred.publicKeySpki,
      authenticatorDataBuf: authData.buf,
      clientDataRawBuf: clientCheck.rawBuffer,
      signatureB64Url: parsed.signature,
    });
    if (!sigOk) {
      return jsonError("Chữ ký Face ID / Touch ID không hợp lệ.", 401, "INVALID_SIGNATURE");
    }

    await prisma.$transaction(async (tx) => {
      await tx.webAuthnChallenge.update({
        where: { id: ch.id },
        data: { usedAt: new Date() },
      });
      await tx.webAuthnCredential.update({
        where: { id: cred.id },
        data: {
          counter: Math.max(cred.counter, authData.signCount),
          lastUsedAt: new Date(),
        },
      });
    });

    const ip = getClientIp(req);

    if (parsed.purpose === "ORDER") {
      const biometricOrderToken = issueBiometricOrderToken(cred.userId);
      return jsonOk({
        verified: true,
        biometricOrderToken,
      });
    }

    const { rawToken, expiresAt } = await createSession({
      userId: cred.userId,
      rememberMe: true,
      userAgent: req.headers.get("user-agent"),
      ipAddress: ip,
    });

    await writeAuditLog({
      actorUserId: cred.userId,
      action: "LOGIN_WEBAUTHN",
      targetType: "User",
      targetId: cred.userId,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    return attachSessionCookie(
      jsonOk({
        user: {
          id: cred.user.id,
          name: cred.user.name,
          role: cred.user.role,
          email: cred.user.email,
        },
        message: "Đăng nhập bằng Face ID / Touch ID thành công.",
      }),
      rawToken,
      expiresAt
    );
  } catch (err) {
    return handleApiError(err);
  }
}
