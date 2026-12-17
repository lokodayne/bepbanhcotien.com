import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import {
  buildVietQrPayload,
  extractOrderTransferCode,
  verifyBankWebhookAuth,
  verifyWebhookSignature,
} from "@/lib/payments/vietqr";
import { getSmtpMailerConfig } from "@/lib/email/mailer";
import {
  issueBiometricOrderToken,
  toBase64Url,
  verifyBiometricOrderToken,
  verifyClientDataJson,
  verifyWebAuthnAssertionSignature,
} from "@/lib/security/webauthn";

describe("security & VietQR primitives", () => {
  it("hashes and verifies passwords with Argon2id", () => {
    const hash = hashPassword("CoTienBakery#2026");
    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(verifyPassword("CoTienBakery#2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("builds valid EMVCo VietQR payload with 4-hex CRC16 and verifies webhook HMAC", () => {
    const payload = buildVietQrPayload({
      bankBin: "970436",
      accountNumber: "1029384756",
      amountVnd: 180000,
      transferContent: "BBCT 261213 ABC12",
    });
    expect(payload.startsWith("000201")).toBe(true);
    expect(payload.includes("A000000727")).toBe(true);
    expect(payload.includes("5303704")).toBe(true);
    expect(payload.includes("5406180000")).toBe(true);
    expect(payload).toMatch(/6304[0-9A-F]{4}$/);

    process.env.PAYMENT_WEBHOOK_SECRET = "test_webhook_secret_123456";
    const body = JSON.stringify({ orderCode: "BBCT-261213-ABC12", amountVnd: 180000 });
    const sig = crypto.createHmac("sha256", "test_webhook_secret_123456").update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig)).toBe(true);
    expect(verifyWebhookSignature(body, "invalid")).toBe(false);

    // Bank-prefixed transfer descriptions (e.g. SePay/Casso/VCB) extract exact BBCT code
    expect(
      extractOrderTransferCode("MBVCB.847123.BBCT20261213A1B2.CT tu 0123456789")
    ).toBe("BBCT20261213A1B2");

    // Token auth headers (Apikey / Bearer) work alongside HMAC
    const apiKeyHeaders = new Headers({ authorization: "Apikey test_webhook_secret_123456" });
    expect(verifyBankWebhookAuth(apiKeyHeaders, body)).toBe(true);
    const badHeaders = new Headers({ authorization: "Apikey wrong_secret" });
    expect(verifyBankWebhookAuth(badHeaders, body)).toBe(false);

    // Zoho Mail SMTP defaults match authenticated SMTP_USER as EMAIL_FROM
    const prevHost = process.env.SMTP_HOST;
    const prevPort = process.env.SMTP_PORT;
    const prevSecure = process.env.SMTP_SECURE;
    const prevUser = process.env.SMTP_USER;
    const prevPass = process.env.SMTP_PASS;
    const prevFrom = process.env.EMAIL_FROM;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_SECURE;
    delete process.env.EMAIL_FROM;
    process.env.SMTP_USER = "bepbanh@zohomail.com";
    process.env.SMTP_PASS = "app-pass-demo";
    const zohoCfg = getSmtpMailerConfig();
    expect(zohoCfg.configured).toBe(true);
    expect(zohoCfg.isZoho).toBe(true);
    expect(zohoCfg.smtpHost).toBe("smtp.zoho.com");
    expect(zohoCfg.smtpPort).toBe(465);
    expect(zohoCfg.smtpSecure).toBe(true);
    expect(zohoCfg.emailFrom).toContain("bepbanh@zohomail.com");
    if (prevHost !== undefined) process.env.SMTP_HOST = prevHost;
    if (prevPort !== undefined) process.env.SMTP_PORT = prevPort;
    if (prevSecure !== undefined) process.env.SMTP_SECURE = prevSecure;
    if (prevUser !== undefined) process.env.SMTP_USER = prevUser;
    if (prevPass !== undefined) process.env.SMTP_PASS = prevPass;
    if (prevFrom !== undefined) process.env.EMAIL_FROM = prevFrom;
  });

  it("verifies WebAuthn ES256 Face ID/Touch ID assertions and biometric order tokens", () => {
    const { publicKey, privateKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
    const spkiB64 = (publicKey.export({ type: "spki", format: "der" }) as Buffer).toString("base64");

    const challenge = "test_challenge_1234567890";
    const clientDataRaw = Buffer.from(
      JSON.stringify({
        type: "webauthn.get",
        challenge,
        origin: "https://bepbanhcotien.vercel.app",
      })
    );
    const clientCheck = verifyClientDataJson({
      clientDataJSONB64Url: toBase64Url(clientDataRaw),
      expectedType: "webauthn.get",
      expectedChallenge: challenge,
      expectedOrigin: "https://bepbanhcotien.vercel.app",
    });
    expect(clientCheck.ok).toBe(true);

    const authDataBuf = Buffer.concat([
      crypto.createHash("sha256").update("bepbanhcotien.vercel.app").digest(),
      Buffer.from([0x05, 0, 0, 0, 1]),
    ]);
    const clientHash = crypto.createHash("sha256").update(clientDataRaw).digest();
    const signedData = Buffer.concat([authDataBuf, clientHash]);
    const sig = crypto.sign("sha256", signedData, privateKey);

    expect(
      verifyWebAuthnAssertionSignature({
        publicKeySpkiB64: spkiB64,
        authenticatorDataBuf: authDataBuf,
        clientDataRawBuf: clientDataRaw,
        signatureB64Url: toBase64Url(sig),
      })
    ).toBe(true);

    const tok = issueBiometricOrderToken("user_123");
    expect(verifyBiometricOrderToken(tok, "user_123")).toBe(true);
    expect(verifyBiometricOrderToken(tok, "user_other")).toBe(false);
  });
});
