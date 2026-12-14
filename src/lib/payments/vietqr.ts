import crypto from "node:crypto";
import QRCode from "qrcode";

function tlv(id: string, value: string): string {
  const len = String(Buffer.byteLength(value, "utf8")).padStart(2, "0");
  return `${id}${len}${value}`;
}

export function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Standards-compliant NAPAS 247 Dynamic EMVCo QR payload.
 * Encodes exact VND amount (tag 54) and transfer content (tag 62.08) so banking apps
 * auto-fill both price and transfer description immediately on scan.
 */
export function buildVietQrPayload(params: {
  bankBin: string;
  accountNumber: string;
  amountVnd: number;
  transferContent: string;
}): string {
  const cleanBin = params.bankBin.replace(/\D/g, "");
  const cleanAccount = params.accountNumber.trim();
  const amountStr = String(Math.round(params.amountVnd));
  const purpose = params.transferContent.replace(/[^a-zA-Z0-9\s-]/g, "").slice(0, 25);

  const bankInfo = tlv("00", cleanBin) + tlv("01", cleanAccount);
  const merchantAccountInfo =
    tlv("00", "A000000727") + tlv("01", bankInfo) + tlv("02", "QRIBFTTA");

  const additionalData = tlv("08", purpose);

  const withoutCrc =
    tlv("00", "01") +
    tlv("01", "12") +
    tlv("38", merchantAccountInfo) +
    tlv("53", "704") +
    tlv("54", amountStr) +
    tlv("58", "VN") +
    tlv("62", additionalData) +
    "6304";

  return withoutCrc + crc16CcittFalse(withoutCrc);
}

export async function renderQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 340,
    margin: 2,
    color: {
      dark: "#10083F",
      light: "#FFFFFF",
    },
  });
}

export function getVietQrBankConfig() {
  const bankBin = (process.env.BANK_BIN || "").trim();
  const bankAccountNumber = (process.env.BANK_ACCOUNT_NUMBER || "").trim();
  const bankAccountName = (process.env.BANK_ACCOUNT_NAME || "").trim();
  const clientId = (process.env.VIETQR_CLIENT_ID || "").trim();
  const apiKey = (process.env.VIETQR_API_KEY || "").trim();
  const template = (process.env.VIETQR_TEMPLATE || "compact2").trim();
  const apiUrl = (process.env.VIETQR_API_URL || "https://api.vietqr.io/v2/generate").trim();

  return {
    bankBin,
    bankAccountNumber,
    bankAccountName,
    clientId,
    apiKey,
    template,
    apiUrl,
    provider:
      clientId && apiKey
        ? "vietqr-api-v2"
        : process.env.VIETQR_PROVIDER_CONFIG || "napas-247-emvco",
    isBankConfigured: Boolean(bankBin && bankAccountNumber),
    isVietQrApiConfigured: Boolean(bankBin && bankAccountNumber && clientId && apiKey),
  };
}

export function buildVietQrQuickLinkUrl(params: {
  bankBin: string;
  accountNumber: string;
  accountName?: string;
  amountVnd: number;
  transferContent: string;
  template?: string;
}): string | null {
  if (!params.bankBin || !params.accountNumber) return null;
  const tpl = params.template || "compact2";
  const qs = new URLSearchParams({
    amount: String(Math.round(params.amountVnd)),
    addInfo: params.transferContent,
    ...(params.accountName ? { accountName: params.accountName } : {}),
  });
  return `https://img.vietqr.io/image/${encodeURIComponent(params.bankBin)}-${encodeURIComponent(
    params.accountNumber
  )}-${encodeURIComponent(tpl)}.png?${qs.toString()}`;
}

export interface GeneratedVietQrResult {
  configured: boolean;
  qrPayload: string;
  qrDataUrl: string | null;
  source: "vietqr-api-v2" | "napas-247-emvco" | "unconfigured";
}

/**
 * Generates a real VietQR code with pre-filled amount and transfer content.
 * - Uses official VietQR API v2 (`POST https://api.vietqr.io/v2/generate`) when
 *   `VIETQR_CLIENT_ID` & `VIETQR_API_KEY` are configured in backend `.env`.
 * - Falls back cleanly to standards-compliant NAPAS 247 Dynamic EMVCo QR when
 *   `BANK_BIN` & `BANK_ACCOUNT_NUMBER` are configured.
 * - Never invents a fake account number when bank details are unconfigured.
 */
export async function generateVietQr(params: {
  bankBin: string;
  accountNumber: string;
  accountName: string;
  amountVnd: number;
  transferContent: string;
  existingPayload?: string | null;
  renderImage?: boolean;
}): Promise<GeneratedVietQrResult> {
  const cleanBin = params.bankBin.replace(/\D/g, "");
  const cleanAccount = params.accountNumber.trim();
  if (!cleanBin || !cleanAccount) {
    return {
      configured: false,
      qrPayload: "",
      qrDataUrl: null,
      source: "unconfigured",
    };
  }

  const cfg = getVietQrBankConfig();
  const emvcoPayload =
    params.existingPayload && params.existingPayload.length > 20
      ? params.existingPayload
      : buildVietQrPayload({
          bankBin: cleanBin,
          accountNumber: cleanAccount,
          amountVnd: params.amountVnd,
          transferContent: params.transferContent,
        });

  if (cfg.clientId && cfg.apiKey) {
    try {
      const res = await fetch(cfg.apiUrl, {
        method: "POST",
        headers: {
          "x-client-id": cfg.clientId,
          "x-api-key": cfg.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          accountNo: cleanAccount,
          accountName: params.accountName || cfg.bankAccountName || "BEP BANH CO TIEN",
          acqId: Number(cleanBin),
          amount: Math.round(params.amountVnd),
          addInfo: params.transferContent,
          format: "text",
          template: cfg.template,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          code?: string;
          data?: { qrCode?: string; qrDataURL?: string };
        };
        if (json.code === "00" && (json.data?.qrDataURL || json.data?.qrCode)) {
          const qrPayload = json.data.qrCode || emvcoPayload;
          const qrDataUrl =
            json.data.qrDataURL || (params.renderImage ? await renderQrDataUrl(qrPayload) : null);
          return {
            configured: true,
            qrPayload,
            qrDataUrl,
            source: "vietqr-api-v2",
          };
        }
      }
    } catch {
      // Fall through to local NAPAS 247 Dynamic EMVCo QR if remote API temporarily times out
    }
  }

  const qrDataUrl = params.renderImage ? await renderQrDataUrl(emvcoPayload) : null;
  return {
    configured: true,
    qrPayload: emvcoPayload,
    qrDataUrl,
    source: "napas-247-emvco",
  };
}

/**
 * Extracts normalized BBCT order transfer content even when wrapped by bank prefixes/suffixes,
 * e.g. "MBVCB.847123.BBCT20261213A1B2.CT tu ..." -> "BBCT20261213A1B2".
 */
export function extractOrderTransferCode(rawContent: string): string {
  const upper = rawContent.toUpperCase();
  const match = upper.match(/BBCT[-_\s]?[0-9]{8}[-_\s]?[A-Z0-9]{4,10}/i);
  if (match) {
    return match[0].replace(/[^A-Z0-9]/g, "");
  }
  return upper.replace(/[^A-Z0-9]/g, "");
}

export function getBankNameFromBin(bin: string): string {
  if (!bin) return "Chưa cấu hình ngân hàng";
  const map: Record<string, string> = {
    "970436": "Vietcombank",
    "970415": "VietinBank",
    "970407": "Techcombank",
    "970422": "MBBank",
    "970418": "BIDV",
    "970416": "ACB",
    "970432": "VPBank",
    "970423": "TPBank",
    "970403": "Sacombank",
    "970441": "VIB",
    "970405": "Agribank",
    "970448": "OCB",
    "970437": "HDBank",
    "970426": "MSB",
    "970443": "SHB",
  };
  return map[bin] || `Ngân hàng (BIN ${bin})`;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const cleanHeader = signatureHeader.replace(/^sha256=/i, "").trim();
  return safeEqual(cleanHeader, expected);
}

/**
 * Supports HMAC-SHA256 (`x-vietqr-signature` / `x-webhook-signature`)
 * AND Vietnamese bank webhook token headers (`Authorization: Apikey <secret>`,
 * `Authorization: Bearer <secret>`, `Secure-Token: <secret>`).
 */
export function verifyBankWebhookAuth(headers: Headers, rawBody: string): boolean {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (!secret) return false;

  const sig = headers.get("x-vietqr-signature") || headers.get("x-webhook-signature");
  if (sig && verifyWebhookSignature(rawBody, sig)) {
    return true;
  }

  const authHeader = headers.get("authorization")?.trim() || "";
  const tokenFromAuth = authHeader.replace(/^(Apikey|Bearer)\s+/i, "").trim();
  if (tokenFromAuth && safeEqual(tokenFromAuth, secret)) {
    return true;
  }

  const secureToken = headers.get("secure-token")?.trim() || headers.get("x-api-key")?.trim() || "";
  if (secureToken && safeEqual(secureToken, secret)) {
    return true;
  }

  return false;
}
