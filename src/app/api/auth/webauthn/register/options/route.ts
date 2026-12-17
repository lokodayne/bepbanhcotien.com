import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import {
  generateWebAuthnChallenge,
  getWebAuthnRpInfo,
  toBase64Url,
} from "@/lib/security/webauthn";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { rpId } = getWebAuthnRpInfo(req);

    const existingCreds = await prisma.webAuthnCredential.findMany({
      where: { userId: session.userId },
      select: { credentialId: true },
    });

    const challenge = generateWebAuthnChallenge();
    await prisma.webAuthnChallenge.create({
      data: {
        challenge,
        userId: session.userId,
        purpose: "REGISTER",
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    return jsonOk({
      options: {
        challenge,
        rp: {
          name: "Bếp Bánh Cô Tiên",
          id: rpId,
        },
        user: {
          id: toBase64Url(Buffer.from(session.userId, "utf8")),
          name: session.user.phone || session.user.email,
          displayName: session.user.name,
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        timeout: 60000,
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
          residentKey: "preferred",
        },
        attestation: "none",
        excludeCredentials: existingCreds.map((c) => ({
          id: c.credentialId,
          type: "public-key",
        })),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
