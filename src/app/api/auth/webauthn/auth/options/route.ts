import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { getCurrentSession } from "@/lib/security/session";
import { generateWebAuthnChallenge, getWebAuthnRpInfo } from "@/lib/security/webauthn";

export const runtime = "nodejs";

const AuthOptionsSchema = z.object({
  purpose: z.enum(["LOGIN", "ORDER"]),
  identifier: z.string().trim().optional(),
});

function normalizePhone(raw: string): string {
  return raw.replace(/[\s.\-()]/g, "").replace(/^\+84/, "0");
}

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const parsed = AuthOptionsSchema.parse(await req.json());
    const { rpId } = getWebAuthnRpInfo(req);

    let userId: string | null = null;
    let allowCredentials: Array<{ id: string; type: "public-key" }> = [];

    if (parsed.purpose === "ORDER") {
      const session = await getCurrentSession();
      if (!session) {
        return jsonError("Vui lòng đăng nhập trước.", 401, "UNAUTHORIZED");
      }
      userId = session.userId;
      const creds = await prisma.webAuthnCredential.findMany({
        where: { userId },
        select: { credentialId: true },
      });
      if (creds.length === 0) {
        return jsonError(
          "Thiết bị này chưa bật Face ID / Touch ID. Hãy bật trong Cài đặt tài khoản hoặc dùng mã PIN 6 số.",
          400,
          "NO_WEBAUTHN_CREDENTIAL"
        );
      }
      allowCredentials = creds.map((c) => ({ id: c.credentialId, type: "public-key" }));
    } else if (parsed.identifier) {
      const clean = parsed.identifier.trim();
      const phone = normalizePhone(clean);
      const user = await prisma.user.findFirst({
        where: {
          deletedAt: null,
          OR: [{ phone }, { email: clean.toLowerCase() }],
        },
        include: { webAuthnCredentials: { select: { credentialId: true } } },
      });
      if (!user || user.webAuthnCredentials.length === 0) {
        return jsonError(
          "Tài khoản này chưa bật Face ID / Touch ID trên iPhone/iPad PWA.",
          404,
          "NO_WEBAUTHN_CREDENTIAL"
        );
      }
      userId = user.id;
      allowCredentials = user.webAuthnCredentials.map((c) => ({
        id: c.credentialId,
        type: "public-key",
      }));
    }

    const challenge = generateWebAuthnChallenge();
    await prisma.webAuthnChallenge.create({
      data: {
        challenge,
        userId,
        purpose: parsed.purpose,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    return jsonOk({
      options: {
        challenge,
        rpId,
        timeout: 60000,
        userVerification: "required",
        allowCredentials,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
