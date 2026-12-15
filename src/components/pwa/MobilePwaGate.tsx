"use client";

import React, { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Phone,
  Smartphone,
  Tablet,
} from "lucide-react";
import {
  BrowserKind,
  DeviceEnvironment,
  IOS_VERSION_OPTIONS,
  IosVersionBucket,
  detectDeviceEnvironment,
  getPwaInstallGuide,
} from "@/lib/pwa-device";
import { isRunningAsInstalledPwa } from "@/lib/pwa-push";

const PWA_PUBLIC_AUTH_ROUTES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/policies",
  "/offline",
];

interface MobilePwaGateProps {
  isAuthenticated: boolean;
  authLoading: boolean;
  canInstallPwa: boolean;
  triggerInstallPwa: () => Promise<boolean>;
  toast: (msg: string, type?: "success" | "error" | "info") => void;
}

export function MobilePwaGate({
  isAuthenticated,
  authLoading,
  canInstallPwa,
  triggerInstallPwa,
  toast,
}: MobilePwaGateProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [ready, setReady] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isAutomated, setIsAutomated] = useState(false);
  const [env, setEnv] = useState<DeviceEnvironment | null>(null);
  const [selectedIos, setSelectedIos] = useState<IosVersionBucket>("ios18");
  const [selectedBrowser, setSelectedBrowser] = useState<BrowserKind>("safari");
  const [copied, setCopied] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const detected = detectDeviceEnvironment(
      navigator.userAgent,
      navigator.platform || "",
      navigator.maxTouchPoints || 0
    );
    const standalone = isRunningAsInstalledPwa();
    setEnv(detected);
    setSelectedIos(detected.iosBucket || "ios18");
    setSelectedBrowser(detected.browser);
    setIsStandalone(standalone);
    setIsAutomated(Boolean(navigator.webdriver));
    setReady(true);

    const onAppInstalled = () => {
      setIsStandalone(true);
    };
    window.addEventListener("appinstalled", onAppInstalled);
    return () => window.removeEventListener("appinstalled", onAppInstalled);
  }, []);

  // Rule 1: Inside installed PWA, unauthenticated users go directly to Login screen!
  useEffect(() => {
    if (!ready || !isStandalone || authLoading || isAuthenticated) return;
    const allowedWithoutLogin = PWA_PUBLIC_AUTH_ROUTES.some((p) => pathname.startsWith(p));
    if (!allowedWithoutLogin) {
      router.replace("/login?source=pwa");
    }
  }, [ready, isStandalone, authLoading, isAuthenticated, pathname, router]);

  // Rule 2: On iPhone, iPad, or Android in regular mobile browser (NOT installed PWA), require using PWA!
  const mustRequireMobilePwa = Boolean(
    ready &&
      !isStandalone &&
      !isAutomated &&
      env?.isMobileOrTablet &&
      pathname !== "/offline"
  );

  // Lock background scroll while Mobile PWA Requirement screen is active
  useEffect(() => {
    if (!mustRequireMobilePwa) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mustRequireMobilePwa]);

  const guide = useMemo(() => {
    if (!env) return null;
    return getPwaInstallGuide(env, {
      iosBucket: env.isAppleMobile ? selectedIos : undefined,
      browser: selectedBrowser,
    });
  }, [env, selectedIos, selectedBrowser]);

  if (!mustRequireMobilePwa || !env || !guide) return null;

  const handleCopyLink = async () => {
    try {
      const shareUrl = window.location.origin;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast("Đã sao chép đường dẫn! Hãy mở trình duyệt và dán để cài app.", "success");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast("Hãy sao chép đường dẫn trên thanh địa chỉ trình duyệt.", "info");
    }
  };

  const handleDirectInstall = async () => {
    setInstalling(true);
    try {
      const ok = await triggerInstallPwa();
      if (ok) {
        toast("Đang cài đặt ứng dụng Bếp Bánh Cô Tiên...", "success");
      } else {
        toast("Hãy làm theo hướng dẫn 3 bước bên dưới để cài đặt.", "info");
      }
    } finally {
      setInstalling(false);
    }
  };

  const browserChoices: Array<{ id: BrowserKind; label: string }> = env.isAppleMobile
    ? [
        { id: "safari", label: "Safari" },
        { id: "chrome", label: "Chrome" },
        { id: "zalo", label: "Zalo" },
        { id: "facebook", label: "Facebook" },
        { id: "coccoc", label: "Trình duyệt khác" },
      ]
    : [
        { id: "chrome", label: "Chrome" },
        { id: "samsung", label: "Samsung Internet" },
        { id: "edge", label: "Edge / Cốc Cốc" },
        { id: "firefox", label: "Firefox" },
        { id: "zalo", label: "Zalo / Facebook" },
      ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-pwa-gate-title"
      className="fixed inset-0 z-[110] overflow-y-auto bg-[#FFF9F5] text-[#10083F]"
    >
      <div className="mx-auto flex min-h-full max-w-lg flex-col justify-between px-4 py-6 sm:px-6 sm:py-8">
        <div className="space-y-5">
          {/* Header & Official Brand Logo */}
          <div className="flex flex-col items-center text-center space-y-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo.png"
              alt="Bếp Bánh Cô Tiên"
              className="h-18 w-18 rounded-full bg-white object-contain shadow-sm ring-2 ring-[#F6DDE0]"
            />

            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#EABAC2] bg-[#FDF2F4] px-3.5 py-1 text-xs font-bold text-[#10083F]">
              {env.device === "ipad" ? (
                <Tablet className="h-3.5 w-3.5" />
              ) : (
                <Smartphone className="h-3.5 w-3.5" />
              )}
              <span>
                Đã nhận diện: {env.deviceLabel}
                {env.osVersion ? ` · ${env.osVersion.label}` : ""} · {env.browserLabel}
              </span>
            </div>

            <h1
              id="mobile-pwa-gate-title"
              className="font-display text-[24px] sm:text-[26px] font-extrabold leading-tight text-[#10083F]"
            >
              Vui lòng cài đặt ứng dụng Bếp Bánh Cô Tiên
            </h1>

            <p className="text-[14.5px] leading-relaxed text-[#4C4461]">
              Trên {env.deviceLabel}, bạn cần cài đặt ứng dụng PWA vào màn hình chính và mở từ ứng dụng để{" "}
              <strong className="text-[#10083F]">đăng nhập, đặt bánh và nhận thông báo đơn hàng tức thì</strong>.
            </p>
          </div>

          {/* One-tap Android native install CTA when available */}
          {canInstallPwa && !guide.needsCopyLink ? (
            <button
              type="button"
              disabled={installing}
              onClick={handleDirectInstall}
              className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-[#10083F] px-6 py-3.5 text-[15.5px] font-bold text-white shadow-sm transition hover:bg-[#1D125E] active:scale-[0.98] disabled:opacity-60 cursor-pointer"
            >
              <Download className="h-5 w-5" />
              {installing ? "Đang cài đặt..." : "Cài đặt ứng dụng Bếp Cô Tiên ngay"}
            </button>
          ) : null}

          {/* Warning + 1-tap copy link for Zalo/Facebook/non-Safari iOS */}
          {guide.warning ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-sm font-semibold text-amber-950">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                <span>{guide.warning}</span>
              </div>
              {guide.needsCopyLink ? (
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#10083F] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#1D125E] cursor-pointer"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied
                    ? "Đã sao chép đường dẫn!"
                    : `Sao chép đường dẫn để mở bằng ${guide.preferredBrowserName}`}
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Version & Browser Selector so users can switch if UA masks iOS version */}
          <div className="rounded-[20px] border border-[#E6DCE9] bg-white p-4 space-y-3.5 shadow-2xs">
            {env.isAppleMobile ? (
              <div className="space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#58506B]">
                  Chọn phiên bản {env.device === "ipad" ? "iPadOS" : "iOS"} của máy bạn
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {IOS_VERSION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedIos(opt.id)}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                        selectedIos === opt.id
                          ? "bg-[#10083F] text-white"
                          : "bg-[#FDF2F4] text-[#10083F] hover:bg-[#F6DDE0]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#58506B]">
                Trình duyệt đang dùng
              </div>
              <div className="flex flex-wrap gap-1.5">
                {browserChoices.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBrowser(b.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                      selectedBrowser === b.id
                        ? "bg-[#10083F] text-white"
                        : "bg-[#F4F0F7] text-[#3E3752] hover:bg-[#EAE3F0]"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Step-by-step instructions card */}
          <div className="rounded-[22px] border border-[#EABAC2]/70 bg-white p-5 space-y-4 shadow-xs">
            <div>
              <h2 className="font-display text-[17.5px] font-bold text-[#10083F] leading-snug">
                {guide.title}
              </h2>
              <p className="mt-1 text-[13.5px] text-[#58506B]">{guide.subtitle}</p>
            </div>

            <ol className="space-y-3">
              {guide.steps.map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl bg-[#FFF9F5] border border-[#F0E6EE] p-3.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10083F] text-xs font-extrabold text-white">
                    {idx + 1}
                  </span>
                  <div className="space-y-0.5">
                    <div className="text-[14.5px] font-bold text-[#10083F]">{step.title}</div>
                    <p className="text-[13.5px] leading-relaxed text-[#4C4461]">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            {guide.note ? (
              <p className="rounded-xl bg-[#EEF2DA]/70 px-3.5 py-2.5 text-xs font-semibold text-[#353D10]">
                Mẹo nhỏ: {guide.note}
              </p>
            ) : null}

            {!guide.needsCopyLink ? (
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-[#DDD5E4] bg-white px-4 py-2 text-xs font-bold text-[#10083F] hover:bg-[#FDF2F4] cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                {copied ? "Đã sao chép đường dẫn website" : "Sao chép đường dẫn để mở trên trình duyệt khác"}
              </button>
            ) : null}
          </div>
        </div>

        {/* Bottom reassurance & hotline */}
        <div className="mt-6 space-y-2 border-t border-[#E6DCE9] pt-4 text-center">
          <p className="text-xs font-semibold text-[#58506B]">
            Sau khi thêm xong, hãy mở biểu tượng <strong className="text-[#10083F]">Bếp Cô Tiên</strong> trên màn hình chính để vào ngay màn hình Đăng nhập.
          </p>
          <a
            href="tel:0989223122"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#10083F] underline"
          >
            <Phone className="h-3.5 w-3.5" /> Cần hỗ trợ cài đặt? Gọi / Nhắn Zalo 0989 223 122
          </a>
        </div>
      </div>
    </div>
  );
}
