"use client";

import React, { useEffect, useState } from "react";
import { BellRing, CheckCircle2, Download, Smartphone } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";
import { getNotificationPermissionState, subscribeCurrentDeviceToPush } from "@/lib/pwa-push";

type PlatformKind = "iphone" | "ipad" | "android" | "windows" | "macos" | "other";

function detectPlatform(): PlatformKind {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  if (/iPad/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ipad";
  if (/iPhone|iPod/i.test(ua)) return "iphone";
  if (/Android/i.test(ua)) return "android";
  if (/Windows/i.test(ua)) return "windows";
  if (/Macintosh|Mac OS X/i.test(ua)) return "macos";
  return "other";
}

export default function InstallPage() {
  const { user, canInstallPwa, triggerInstallPwa, toast } = useApp();
  const [platform, setPlatform] = useState<PlatformKind>("other");
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | "unsupported">("default");
  const [enablingNotif, setEnablingNotif] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    setNotifPerm(getNotificationPermissionState());
  }, []);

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

  const guides: Record<PlatformKind, { title: string; steps: string[] }> = {
    iphone: {
      title: "Hướng dẫn cài đặt trên iPhone",
      steps: [
        "Mở trang Bếp Bánh Cô Tiên hiện tại bằng trình duyệt Safari.",
        "Nhấn vào biểu tượng Share (Chia sẻ) ở thanh dưới cùng.",
        "Cuộn xuống và chọn Add to Home Screen (Thêm vào MH chính) → Nhấn Thêm.",
      ],
    },
    ipad: {
      title: "Hướng dẫn cài đặt trên iPad",
      steps: [
        "Mở trang Bếp Bánh Cô Tiên hiện tại bằng trình duyệt Safari.",
        "Nhấn vào biểu tượng Share (Chia sẻ) trên thanh công cụ.",
        "Chọn Add to Home Screen (Thêm vào MH chính) → Xác nhận.",
      ],
    },
    android: {
      title: "Hướng dẫn cài đặt trên Android",
      steps: [
        "Mở website bằng trình duyệt Chrome hoặc trình duyệt hỗ trợ PWA.",
        "Nhấn nút Cài đặt ứng dụng bên dưới hoặc mở menu ⋮ → Install App / Add to Home Screen.",
      ],
    },
    windows: {
      title: "Hướng dẫn cài đặt trên Windows",
      steps: [
        "Mở website bằng Google Chrome hoặc Microsoft Edge.",
        "Nhấn nút Cài đặt ứng dụng bên dưới hoặc biểu tượng Install App trên thanh địa chỉ.",
      ],
    },
    macos: {
      title: "Hướng dẫn cài đặt trên macOS",
      steps: [
        "Mở bằng Safari (File → Add to Dock) hoặc Chrome / Edge (biểu tượng Install App trên thanh địa chỉ).",
      ],
    },
    other: {
      title: "Hướng dẫn cài đặt ứng dụng PWA",
      steps: [
        "Mở website bằng trình duyệt hiện đại (Safari, Chrome hoặc Edge) và chọn Add to Home Screen / Install App.",
      ],
    },
  };

  const activeGuide = guides[platform];

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-12 space-y-6">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-2xl bg-[#10083F] text-white flex items-center justify-center">
          <Smartphone className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-serif-heading text-3xl sm:text-4xl font-bold">Cài đặt ứng dụng</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Cài đặt ứng dụng PWA để đặt bánh nhanh và nhận thông báo đơn hàng theo thời gian thực.
          </p>
        </div>
      </div>

      <Card className="p-6 flex flex-wrap items-center justify-between gap-4 border-[var(--border-strong)]">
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
                : "Khi cài xong và mở ứng dụng lần đầu, hệ thống yêu cầu nhấn chấp nhận mở thông báo để báo ngay mọi cập nhật đơn hàng."}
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
        <Card className="p-6 bg-[#F6DDE0]/40 border-[#10083F]/20 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-bold text-[#10083F]">Trình duyệt của bạn hỗ trợ cài đặt trực tiếp</div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Nhấn nút bên cạnh để thêm Bếp Bánh Cô Tiên vào thiết bị.
            </p>
          </div>
          <Button onClick={handleInstall}>
            <Download className="h-4 w-4" /> Cài đặt ngay
          </Button>
        </Card>
      ) : null}

      <Card className="p-6 space-y-4">
        <h2 className="font-serif-heading text-2xl font-bold">{activeGuide.title}</h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-[var(--text-secondary)]">
          {activeGuide.steps.map((s, idx) => (
            <li key={idx}>{s}</li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
