"use client";

export type PushSyncResult = {
  ok: boolean;
  permission: NotificationPermission | "unsupported";
  subscribed: boolean;
  reason?: string;
};

const PWA_SESSION_KEY = "bbct_pwa_session";

export function markInstalledPwaSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PWA_SESSION_KEY, "1");
  } catch {
    // ignore storage restrictions
  }
}

export function isRunningAsInstalledPwa(): boolean {
  if (typeof window === "undefined") return false;

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("source") === "pwa") {
      markInstalledPwaSession();
      return true;
    }
    if (window.sessionStorage.getItem(PWA_SESSION_KEY) === "1") {
      return true;
    }
  } catch {
    // ignore
  }

  const standaloneMedia =
    typeof window.matchMedia === "function" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: window-controls-overlay)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches);

  const iosStandalone = Boolean(
    (window.navigator as Navigator & { standalone?: boolean }).standalone
  );

  const androidTrustedApp =
    typeof document !== "undefined" && document.referrer.startsWith("android-app://");

  if (standaloneMedia || iosStandalone || androidTrustedApp) {
    markInstalledPwaSession();
    return true;
  }

  return false;
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function getNotificationPermissionState(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function subscribeCurrentDeviceToPush(isAuthenticated: boolean): Promise<PushSyncResult> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { ok: false, permission: "unsupported", subscribed: false, reason: "UNSUPPORTED" };
  }

  const permission = Notification.permission;
  if (permission !== "granted") {
    return { ok: false, permission, subscribed: false, reason: "PERMISSION_NOT_GRANTED" };
  }

  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { ok: true, permission, subscribed: false, reason: "PUSH_MANAGER_UNAVAILABLE" };
  }

  try {
    const registration = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;

    const cfgRes = await fetch("/api/notifications/push-subscribe", { cache: "no-store" });
    if (!cfgRes.ok) {
      return { ok: true, permission, subscribed: false, reason: "CONFIG_FETCH_FAILED" };
    }
    const cfg = (await cfgRes.json()) as { configured?: boolean; publicKey?: string | null };
    if (!cfg.configured || !cfg.publicKey) {
      return { ok: true, permission, subscribed: false, reason: "VAPID_NOT_CONFIGURED" };
    }

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await Promise.race([
        registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(cfg.publicKey),
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("PUSH_SUBSCRIBE_TIMEOUT")), 8000)
        ),
      ]);
    }

    if (!isAuthenticated) {
      // Browser subscription is active; AppProviders will persist it to DB right after login.
      return { ok: true, permission, subscribed: true, reason: "PENDING_LOGIN_SYNC" };
    }

    const subJson = subscription.toJSON();
    if (!subJson.endpoint || !subJson.keys?.p256dh || !subJson.keys?.auth) {
      return { ok: false, permission, subscribed: false, reason: "INVALID_SUBSCRIPTION_KEYS" };
    }

    const saveRes = await fetch("/api/notifications/push-subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpoint: subJson.endpoint,
        keys: {
          p256dh: subJson.keys.p256dh,
          auth: subJson.keys.auth,
        },
      }),
    });

    return {
      ok: saveRes.ok,
      permission,
      subscribed: saveRes.ok,
      reason: saveRes.ok ? undefined : "SERVER_SAVE_FAILED",
    };
  } catch (err) {
    return {
      ok: false,
      permission,
      subscribed: false,
      reason: err instanceof Error ? err.message : "PUSH_SUBSCRIBE_ERROR",
    };
  }
}

export async function unsubscribeCurrentDeviceFromPush(): Promise<boolean> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return false;
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) return true;
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    await fetch("/api/notifications/push-subscribe", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ endpoint }),
    });
    return true;
  } catch {
    return false;
  }
}
