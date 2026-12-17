import crypto from "node:crypto";
import { NextRequest } from "next/server";

export function toBase64Url(buf: Buffer | Uint8Array): string {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function fromBase64Url(str: string): Buffer {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + "=".repeat(padLen), "base64");
}

export function generateWebAuthnChallenge(): string {
  return toBase64Url(crypto.randomBytes(32));
}

export function getWebAuthnRpInfo(req: NextRequest): { rpId: string; expectedOrigin: string } {
  const hostHeader = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
  const protoHeader = req.headers.get("x-forwarded-proto") || (hostHeader.startsWith("localhost") ? "http" : "https");
  const rpId = hostHeader.split(":")[0].toLowerCase();
  const originHeader = req.headers.get("origin");
  const expectedOrigin = originHeader || `${protoHeader}://${hostHeader}`;
  return { rpId, expectedOrigin };
}

export function verifyClientDataJson(params: {
  clientDataJSONB64Url: string;
  expectedType: "webauthn.create" | "webauthn.get";
  expectedChallenge: string;
  expectedOrigin: string;
}): { ok: boolean; rawBuffer: Buffer; reason?: string } {
  const rawBuffer = fromBase64Url(params.clientDataJSONB64Url);
  let parsed: { type?: string; challenge?: string; origin?: string };
  try {
    parsed = JSON.parse(rawBuffer.toString("utf8"));
  } catch {
    return { ok: false, rawBuffer, reason: "INVALID_CLIENT_DATA_JSON" };
  }

  if (parsed.type !== params.expectedType) {
    return { ok: false, rawBuffer, reason: "INVALID_TYPE" };
  }
  if (parsed.challenge !== params.expectedChallenge) {
    return { ok: false, rawBuffer, reason: "CHALLENGE_MISMATCH" };
  }
  if (parsed.origin !== params.expectedOrigin) {
    return { ok: false, rawBuffer, reason: "ORIGIN_MISMATCH" };
  }
  return { ok: true, rawBuffer };
}

export function parseAuthenticatorData(authDataB64Url: string) {
  const buf = fromBase64Url(authDataB64Url);
  if (buf.length < 37) {
    throw new Error("AUTH_DATA_TOO_SHORT");
  }
  const rpIdHash = buf.subarray(0, 32);
  const flags = buf[32];
  const userPresent = Boolean(flags & 0x01);
  const userVerified = Boolean(flags & 0x04);
  const signCount = buf.readUInt32BE(33);
  return { buf, rpIdHash, flags, userPresent, userVerified, signCount };
}

export function verifyRpIdHash(rpIdHash: Buffer, expectedRpId: string): boolean {
  const expected = crypto.createHash("sha256").update(expectedRpId).digest();
  return rpIdHash.length === expected.length && crypto.timingSafeEqual(rpIdHash, expected);
}

export function verifyWebAuthnAssertionSignature(params: {
  publicKeySpkiB64: string;
  authenticatorDataBuf: Buffer;
  clientDataRawBuf: Buffer;
  signatureB64Url: string;
}): boolean {
  try {
    const clientDataHash = crypto.createHash("sha256").update(params.clientDataRawBuf).digest();
    const signedData = Buffer.concat([params.authenticatorDataBuf, clientDataHash]);
    const signatureBuf = fromBase64Url(params.signatureB64Url);
    const spkiBuf = Buffer.from(params.publicKeySpkiB64, "base64");
    const pubKey = crypto.createPublicKey({ key: spkiBuf, format: "der", type: "spki" });
    return crypto.verify("sha256", signedData, pubKey, signatureBuf);
  } catch {
    return false;
  }
}

function getBiometricSecret(): string {
  return process.env.AUTH_SECRET || "dev-bepbanhcotien-webauthn-secret";
}

export function issueBiometricOrderToken(userId: string): string {
  const exp = Date.now() + 3 * 60 * 1000;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${userId}.${exp}.${nonce}`;
  const sig = crypto
    .createHmac("sha256", getBiometricSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyBiometricOrderToken(token: string, expectedUserId: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 4) return false;
  const [userId, expStr, nonce, sig] = parts;
  if (userId !== expectedUserId) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const payload = `${userId}.${expStr}.${nonce}`;
  const expectedSig = crypto
    .createHmac("sha256", getBiometricSecret())
    .update(payload)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
