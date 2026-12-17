"use client";

import { isRunningAsInstalledPwa } from "@/lib/pwa-push";

function bufferToBase64Url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window
    .btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function bufferToBase64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64UrlToUint8Array(str: string): Uint8Array<ArrayBuffer> {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = window.atob(padded + "=".repeat(padLen));
  const buffer = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function isIosOrIpadOs(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  if (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) return true;
  return false;
}

export function getIosBiometricDeviceLabel(): string {
  if (typeof navigator === "undefined") return "iPhone / iPad PWA";
  const ua = navigator.userAgent || "";
  if (/iPad/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    return "iPad PWA (Face ID / Touch ID)";
  }
  return "iPhone PWA (Face ID / Touch ID)";
}

/**
 * Strictly returns true ONLY when:
 * 1. Running as an installed PWA (standalone mode)
 * 2. Device is iPhone or iPad (iOS / iPadOS)
 * 3. Device supports Face ID or Touch ID (WebAuthn Platform Authenticator)
 */
export async function isIosPwaBiometricEligible(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!isRunningAsInstalledPwa()) return false;
  if (!isIosOrIpadOs()) return false;
  if (
    typeof window.PublicKeyCredential === "undefined" ||
    typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== "function"
  ) {
    return false;
  }
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function enrollIosPwaBiometric(): Promise<{ ok: boolean; message?: string; error?: string }> {
  try {
    const optRes = await fetch("/api/auth/webauthn/register/options", { method: "POST" });
    const optData = await optRes.json();
    if (!optRes.ok) {
      return { ok: false, error: optData.error || "Không thể khởi tạo đăng ký Face ID / Touch ID." };
    }

    const opts = optData.options;
    const publicKey: PublicKeyCredentialCreationOptions = {
      challenge: base64UrlToUint8Array(opts.challenge),
      rp: opts.rp,
      user: {
        id: base64UrlToUint8Array(opts.user.id),
        name: opts.user.name,
        displayName: opts.user.displayName,
      },
      pubKeyCredParams: opts.pubKeyCredParams,
      timeout: opts.timeout,
      authenticatorSelection: opts.authenticatorSelection,
      attestation: "none",
      excludeCredentials: (opts.excludeCredentials || []).map((c: { id: string }) => ({
        id: base64UrlToUint8Array(c.id),
        type: "public-key",
      })),
    };

    const cred = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null;
    if (!cred) {
      return { ok: false, error: "Bạn đã hủy đăng ký Face ID / Touch ID." };
    }

    const response = cred.response as AuthenticatorAttestationResponse;
    const spkiBuf = typeof response.getPublicKey === "function" ? response.getPublicKey() : null;
    if (!spkiBuf) {
      return {
        ok: false,
        error: "Phiên bản iOS/iPadOS này chưa hỗ trợ xuất khóa Face ID. Vui lòng cập nhật iOS mới hơn.",
      };
    }

    const algorithm =
      typeof response.getPublicKeyAlgorithm === "function"
        ? response.getPublicKeyAlgorithm()
        : -7;

    const verifyRes = await fetch("/api/auth/webauthn/register/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        challenge: opts.challenge,
        credentialId: bufferToBase64Url(cred.rawId),
        publicKeySpki: bufferToBase64(spkiBuf),
        algorithm,
        clientDataJSON: bufferToBase64Url(response.clientDataJSON),
        deviceLabel: getIosBiometricDeviceLabel(),
      }),
    });
    const verifyData = await verifyRes.json();
    if (!verifyRes.ok) {
      return { ok: false, error: verifyData.error || "Không thể lưu khóa Face ID / Touch ID." };
    }
    return { ok: true, message: verifyData.message };
  } catch (err) {
    if (err instanceof DOMException && err.name === "NotAllowedError") {
      return { ok: false, error: "Đã hủy xác thực Face ID / Touch ID." };
    }
    return { ok: false, error: "Không thể kích hoạt Face ID / Touch ID trên thiết bị này." };
  }
}

export async function authenticateIosPwaBiometric(
  purpose: "LOGIN" | "ORDER",
  identifier?: string
): Promise<{
  ok: boolean;
  biometricOrderToken?: string;
  user?: { id: string; name: string; role: string; email: string };
  error?: string;
}> {
  try {
    const optRes = await fetch("/api/auth/webauthn/auth/options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose, identifier }),
    });
    const optData = await optRes.json();
    if (!optRes.ok) {
      return { ok: false, error: optData.error || "Chưa bật Face ID / Touch ID cho tài khoản này." };
    }

    const opts = optData.options;
    const publicKey: PublicKeyCredentialRequestOptions = {
      challenge: base64UrlToUint8Array(opts.challenge),
      rpId: opts.rpId,
      timeout: opts.timeout,
      userVerification: "required",
      allowCredentials: (opts.allowCredentials || []).map((c: { id: string }) => ({
        id: base64UrlToUint8Array(c.id),
        type: "public-key",
      })),
    };

    const assertion = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential | null;
    if (!assertion) {
      return { ok: false, error: "Bạn đã hủy xác thực Face ID / Touch ID." };
    }

    const response = assertion.response as AuthenticatorAssertionResponse;
    const verifyRes = await fetch("/api/auth/webauthn/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        purpose,
        challenge: opts.challenge,
        credentialId: bufferToBase64Url(assertion.rawId),
        clientDataJSON: bufferToBase64Url(response.clientDataJSON),
        authenticatorData: bufferToBase64Url(response.authenticatorData),
        signature: bufferToBase64Url(response.signature),
      }),
    });
    const verifyData = await verifyRes.json();
    if (!verifyRes.ok) {
      return { ok: false, error: verifyData.error || "Xác thực Face ID / Touch ID thất bại." };
    }
    return {
      ok: true,
      biometricOrderToken: verifyData.biometricOrderToken,
      user: verifyData.user,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "NotAllowedError") {
      return { ok: false, error: "Đã hủy xác thực Face ID / Touch ID." };
    }
    return { ok: false, error: "Không thể xác thực Face ID / Touch ID." };
  }
}
