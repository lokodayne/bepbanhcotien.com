"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { vi } from "@/lib/i18n/vi";
import { en } from "@/lib/i18n/en";
import { PwaNotificationGate } from "@/components/pwa/PwaNotificationGate";
import { MobilePwaGate } from "@/components/pwa/MobilePwaGate";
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
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={`pointer-events-auto rounded-2xl px-4 py-3 text-[14.5px] font-semibold shadow-lg border ${
                item.type === "error"
                  ? "bg-red-50 text-red-900 border-red-200 dark:bg-red-950 dark:text-red-100 dark:border-red-800"
                  : item.type === "success"
                  ? "bg-[#EEF2DA] text-[#353D10] border-[#A2AD55]/40 dark:bg-[#232A12] dark:text-[#E5EEB5]"
                  : "bg-[var(--surface-card)] text-[var(--text-primary)] border-[var(--border-subtle)]"
              }`}
            >
              {item.message}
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
