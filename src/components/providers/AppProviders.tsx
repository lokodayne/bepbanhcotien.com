"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { vi } from "@/lib/i18n/vi";
import { en } from "@/lib/i18n/en";
import { PwaNotificationGate } from "@/components/pwa/PwaNotificationGate";
import { MobilePwaGate } from "@/components/pwa/MobilePwaGate";
import { CartDrawer } from "@/components/layout/CartDrawer";
import {
  getNotificationPermissionState,
  markInstalledPwaSession,
  subscribeCurrentDeviceToPush,
} from "@/lib/pwa-push";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  role: "FOUNDER" | "ADMIN" | "STAFF" | "CUSTOMER";
  emailVerifiedAt: string | null;
  mustChangePassword: boolean;
  totpEnabled: boolean;
  hasPassword: boolean;
  hasOrderPin?: boolean;
  pinLockedUntil?: string | null;
  hasBiometricPasskey?: boolean;
  providers: string[];
  language: string;
  appearance: string;
  rewardPoints: number;
  createdAt: string;
};

type ToastItem = { id: string; message: string; type: "success" | "error" | "info" };

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface AppContextValue {
  user: SessionUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  cartCount: number;
  setCartCountDirect: (count: number) => void;
  bumpCartCount: (delta: number) => void;
  refreshCart: () => Promise<void>;
  lang: "vi" | "en";
  setLang: (l: "vi" | "en") => void;
  t: typeof vi | typeof en;
  appearance: "light" | "dark" | "system";
  setAppearance: (a: "light" | "dark" | "system") => void;
  logoUrl: string | null;
  toast: (message: string, type?: "success" | "error" | "info") => void;
  cartDrawerOpen: boolean;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  canInstallPwa: boolean;
  triggerInstallPwa: () => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [lang, setLangState] = useState<"vi" | "en">("vi");
  const [appearance, setAppearanceState] = useState<"light" | "dark" | "system">("light");
  const [logoUrl, setLogoUrl] = useState<string | null>("/brand/logo.png");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const toast = useCallback((message: string, type: "success" | "error" | "info" = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        if (data.user?.language === "en" || data.user?.language === "vi") {
          setLangState(data.user.language);
        }
        if (
          data.user?.appearance === "light" ||
          data.user?.appearance === "dark" ||
          data.user?.appearance === "system"
        ) {
          setAppearanceState(data.user.appearance);
        }
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const bumpCartCount = useCallback((delta: number) => {
    setCartCount((c) => Math.max(0, c + delta));
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCartCount(data.itemCount || 0);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshCart();
    fetch("/api/policies-config")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.store?.logoUrl) setLogoUrl(d.store.logoUrl);
      })
      .catch(() => {});
  }, [refreshUser, refreshCart]);

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const isDark =
        appearance === "dark" ||
        (appearance === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
      root.classList.toggle("dark", isDark);
    };
    apply();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [appearance]);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
      const onSwMessage = (event: MessageEvent) => {
        const msg = event.data as { type?: string; payload?: { title?: string; body?: string } } | null;
        if (msg?.type === "BBCT_PUSH_RECEIVED") {
          if (msg.payload?.title) {
            toast(`${msg.payload.title}${msg.payload.body ? ` — ${msg.payload.body}` : ""}`, "info");
          }
          window.dispatchEvent(new CustomEvent("bbct:notification"));
        }
      };
      navigator.serviceWorker.addEventListener("message", onSwMessage);
      return () => {
        navigator.serviceWorker.removeEventListener("message", onSwMessage);
      };
    }
    return undefined;
  }, [toast]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  // Auto-sync browser Web Push subscription to DB whenever user signs in with granted permission
  useEffect(() => {
    if (user && getNotificationPermissionState() === "granted") {
      subscribeCurrentDeviceToPush(true).catch(() => {});
    }
  }, [user]);

  // Live PWA notification poller (ensures BOTH Admin/Founder/Staff and Member get instant
  // in-app toast + OS/PWA notification + live bell badge even if background Web Push is delayed)
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const seenIds = new Set<string>();
    let initialized = false;

    const pollNotifications = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/notifications?limit=10", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          items?: Array<{
            id: string;
            title: string;
            body: string;
            linkUrl: string | null;
            isRead: boolean;
          }>;
          unreadCount?: number;
        };
        const items = data.items || [];
        const unread = items.filter((n) => !n.isRead);

        if (!initialized) {
          for (const item of items) seenIds.add(item.id);
          initialized = true;
          if (typeof navigator !== "undefined" && "setAppBadge" in navigator) {
            const nav = navigator as Navigator & {
              setAppBadge?: (count?: number) => Promise<void>;
              clearAppBadge?: () => Promise<void>;
            };
            if ((data.unreadCount || 0) > 0) {
              nav.setAppBadge?.(data.unreadCount).catch(() => {});
            } else {
              nav.clearAppBadge?.().catch(() => {});
            }
          }
          return;
        }

        const fresh = unread.filter((n) => !seenIds.has(n.id));
        if (fresh.length > 0) {
          for (const n of fresh) {
            seenIds.add(n.id);
            toast(`${n.title}${n.body ? ` — ${n.body}` : ""}`, "info");
            if (getNotificationPermissionState() === "granted" && "serviceWorker" in navigator) {
              navigator.serviceWorker.ready
                .then((reg) =>
                  reg.showNotification(n.title, {
                    body: n.body,
                    icon: "/icons/icon-192.png",
                    badge: "/icons/icon-192.png",
                    tag: `bbct-notif-${n.id}`,
                    data: { url: n.linkUrl || "/" },
                  })
                )
                .catch(() => {});
            }
          }
          window.dispatchEvent(new CustomEvent("bbct:notification"));
        }

        if (typeof navigator !== "undefined" && "setAppBadge" in navigator) {
          const nav = navigator as Navigator & {
            setAppBadge?: (count?: number) => Promise<void>;
            clearAppBadge?: () => Promise<void>;
          };
          if ((data.unreadCount || 0) > 0) {
            nav.setAppBadge?.(data.unreadCount).catch(() => {});
          } else {
            nav.clearAppBadge?.().catch(() => {});
          }
        }
      } catch {
        // ignore transient network errors
      }
    };

    void pollNotifications();
    const timer = window.setInterval(pollNotifications, 15000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void pollNotifications();
    };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user, toast]);

  const triggerInstallPwa = async () => {
    if (!installPrompt) return false;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
      markInstalledPwaSession();
      window.dispatchEvent(new Event("appinstalled"));
      return true;
    }
    return false;
  };

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        refreshUser,
        cartCount,
        setCartCountDirect: setCartCount,
        bumpCartCount,
        refreshCart,
        lang,
        setLang: setLangState,
        t: lang === "en" ? en : vi,
        appearance,
        setAppearance: setAppearanceState,
        logoUrl,
        toast,
        cartDrawerOpen,
        openCartDrawer: () => setCartDrawerOpen(true),
        closeCartDrawer: () => setCartDrawerOpen(false),
        canInstallPwa: Boolean(installPrompt),
        triggerInstallPwa,
      }}
    >
      {children}
      <MobilePwaGate
        isAuthenticated={Boolean(user)}
        authLoading={authLoading}
        canInstallPwa={Boolean(installPrompt)}
        triggerInstallPwa={triggerInstallPwa}
        toast={toast}
      />
      <PwaNotificationGate
        isAuthenticated={Boolean(user)}
        onEnabled={() => toast("Đã bật thông báo thành công.", "success")}
      />
      <CartDrawer open={cartDrawerOpen} onClose={() => setCartDrawerOpen(false)} />
      <div
        aria-live="polite"
        className="fixed bottom-20 lg:bottom-5 right-4 z-[80] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 18, scaleX: 0.72, scaleY: 0.82 }}
              animate={{ opacity: 1, y: 0, scaleX: 1, scaleY: 1 }}
              exit={{ opacity: 0, y: 8, scaleX: 0.88, scaleY: 0.92 }}
              transition={{ type: "spring", stiffness: 520, damping: 26, mass: 0.7 }}
              className={`pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-3 text-[14px] font-semibold shadow-lg border backdrop-blur-md ${
                item.type === "error"
                  ? "bg-red-50/95 text-red-900 border-red-200 dark:bg-red-950/95 dark:text-red-100 dark:border-red-800"
                  : item.type === "success"
                  ? "bg-[#EEF2DA]/95 text-[#353D10] border-[#A2AD55]/50 dark:bg-[#232A12]/95 dark:text-[#E5EEB5]"
                  : "bg-[var(--surface-card)]/95 text-[var(--text-primary)] border-[var(--border-subtle)]"
              }`}
            >
              {item.type === "error" ? (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              ) : item.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#119C72]" />
              ) : (
                <Info className="h-4 w-4 shrink-0 text-[#10083F] dark:text-[#F8C9D0]" />
              )}
              <span className="flex-1 leading-snug">{item.message}</span>
              <button
                type="button"
                aria-label="Đóng thông báo"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== item.id))}
                className="opacity-55 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
}
