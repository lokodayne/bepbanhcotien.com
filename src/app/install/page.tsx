"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Smartphone,
  Tablet,
} from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";
import { getNotificationPermissionState, subscribeCurrentDeviceToPush } from "@/lib/pwa-push";
import {
  BrowserKind,
  DeviceEnvironment,
  IOS_VERSION_OPTIONS,
  IosVersionBucket,
  detectDeviceEnvironment,
  getPwaInstallGuide,
} from "@/lib/pwa-device";

export default function InstallPage() {
  const { user, canInstallPwa, triggerInstallPwa, toast } = useApp();
  const [env, setEnv] = useState<DeviceEnvironment | null>(null);
  const [selectedIos, setSelectedIos] = useState<IosVersionBucket>("ios18");
  const [selectedBrowser, setSelectedBrowser] = useState<BrowserKind>("safari");
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | "unsupported">("default");
  const [enablingNotif, setEnablingNotif] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const detected = detectDeviceEnvironment(
      navigator.userAgent,
      navigator.platform || "",
      navigator.maxTouchPoints || 0
    );
    setEnv(detected);
    setSelectedIos(detected.iosBucket || "ios18");
    setSelectedBrowser(detected.browser);
    setNotifPerm(getNotificationPermissionState());
  }, []);

  const guide = useMemo(() => {
    if (!env) return null;
    return getPwaInstallGuide(env, {
      iosBucket: env.isAppleMobile ? selectedIos : undefined,
      browser: env.isMobileOrTablet ? selectedBrowser : undefined,
    });
  }, [env, selectedIos, selectedBrowser]);

  const handleEnableNotifications = async () => {
    if (!("Notification" in window)) return;
    setEnablingNotif(true);
    try {
      const perm = await Notification.requestPermission();
      setNotifPerm(perm);
      if (perm === "granted") {
        await subscribeCurrentDeviceToPush(Boolean(user));
        toast("Đã bật thông báo đẩy Bếp Bánh Cô Tiên.", "success");
      } else {
        toast("Vui lòng chọn Cho phép trong trình duyệt để nhận thông báo đơn hàng.", "error");
      }
    } finally {
      setEnablingNotif(false);
    }
  };

  const handleInstall = async () => {
    const accepted = await triggerInstallPwa();
    if (accepted) {
      toast("Đã bắt đầu cài đặt ứng dụng Bếp Bánh Cô Tiên!", "success");
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      toast("Đã sao chép đường dẫn website.", "success");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast("Hãy sao chép đường dẫn trên thanh địa chỉ.", "info");
    }
  };

  const browserChoices: Array<{ id: BrowserKind; label: string }> = env?.isAppleMobile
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
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center gap-3.5">
        <div className="h-12 w-12 rounded-2xl bg-[#10083F] text-white flex items-center justify-center shrink-0">
          {env?.device === "ipad" ? (
            <Tablet className="h-6 w-6" />
          ) : (
            <Smartphone className="h-6 w-6" />
          )}
        </div>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            Cài đặt ứng dụng Bếp Bánh Cô Tiên
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {env
              ? `Thiết bị nhận diện: ${env.deviceLabel}${env.osVersion ? ` · ${env.osVersion.label}` : ""} · ${env.browserLabel}`
              : "Cài đặt ứng dụng PWA để mở thẳng màn hình đăng nhập và nhận thông báo đơn hàng."}
          </p>
        </div>
      </div>

      <Card className="p-5 flex flex-wrap items-center justify-between gap-4 border-[var(--border-strong)]">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#F6DDE0] text-[#10083F] flex items-center justify-center shrink-0">
            {notifPerm === "granted" ? (
              <CheckCircle2 className="h-5 w-5 text-[#4D571B]" />
            ) : (
              <BellRing className="h-5 w-5" />
            )}
          </div>
          <div>
            <div className="font-bold text-sm text-[var(--text-primary)]">
              Thông báo đơn hàng &amp; xác nhận (bắt buộc khi mở app PWA)
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 max-w-lg">
              {notifPerm === "granted"
                ? "Thiết bị này đã bật quyền thông báo đẩy cho đơn mới, xác nhận, VietQR, giao bánh và sự cố."
                : "Khi cài xong và mở ứng dụng lần đầu, hệ thống yêu cầu nhấn chấp nhận mở thông báo và đưa thẳng tới màn hình Đăng nhập."}
            </p>
          </div>
        </div>
        {notifPerm !== "granted" && notifPerm !== "unsupported" ? (
          <Button size="sm" loading={enablingNotif} onClick={handleEnableNotifications}>
            <BellRing className="h-4 w-4" /> Bật thông báo ngay
          </Button>
        ) : null}
      </Card>

      {canInstallPwa ? (
        <Card className="p-5 bg-[#FDF2F4] border-[#EABAC2] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-bold text-[#10083F]">Trình duyệt của bạn hỗ trợ cài đặt trực tiếp</div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Nhấn nút bên cạnh để thêm Bếp Bánh Cô Tiên vào màn hình chính.
            </p>
          </div>
          <Button onClick={handleInstall}>
            <Download className="h-4 w-4" /> Cài đặt ngay
          </Button>
        </Card>
      ) : null}

      {env?.isMobileOrTablet ? (
        <Card className="p-5 space-y-4">
          {env.isAppleMobile ? (
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Phiên bản {env.device === "ipad" ? "iPadOS" : "iOS"}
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
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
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
                      : "bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:bg-[#F6DDE0]"
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </Card>
      ) : null}

      {guide ? (
        <Card className="p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
              {guide.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">{guide.subtitle}</p>
          </div>

          {guide.warning ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-sm font-semibold text-amber-950">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                <span>{guide.warning}</span>
              </div>
              {guide.needsCopyLink ? (
                <Button size="sm" onClick={handleCopyLink}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copied
                    ? "Đã sao chép đường dẫn!"
                    : `Sao chép đường dẫn để mở bằng ${guide.preferredBrowserName}`}
                </Button>
              ) : null}
            </div>
          ) : null}

          <ol className="space-y-3">
            {guide.steps.map((s, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-2xl bg-[#FFF9F5] border border-[var(--border-subtle)] p-4"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10083F] text-xs font-extrabold text-white">
                  {idx + 1}
                </span>
                <div>
                  <div className="text-sm font-bold text-[#10083F]">{s.title}</div>
                  <p className="text-sm text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                    {s.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          {guide.note ? (
            <p className="rounded-xl bg-[#EEF2DA]/70 px-3.5 py-2.5 text-xs font-semibold text-[#353D10]">
              Mẹo nhỏ: {guide.note}
            </p>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
