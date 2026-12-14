"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BellRing, CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import {
  getNotificationPermissionState,
  isRunningAsInstalledPwa,
  markInstalledPwaSession,
  subscribeCurrentDeviceToPush,
} from "@/lib/pwa-push";

type PlatformKind = "ios" | "android" | "desktop";

function detectGatePlatform(): PlatformKind {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

interface PwaNotificationGateProps {
  isAuthenticated: boolean;
  onEnabled?: () => void;
}

export function PwaNotificationGate({
  isAuthenticated,
  onEnabled,
}: PwaNotificationGateProps) {
  const [pwaActive, setPwaActive] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("granted");
  const [requesting, setRequesting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [platform, setPlatform] = useState<PlatformKind>("desktop");

  const checkState = useCallback(() => {
    const installed = isRunningAsInstalledPwa();
    const perm = getNotificationPermissionState();
    setPwaActive(installed);
    setPermission(perm);
    if (installed && perm === "granted") {
      subscribeCurrentDeviceToPush(isAuthenticated).catch(() => {});
    }
  }, [isAuthenticated]);

  useEffect(() => {
    setPlatform(detectGatePlatform());
    checkState();

    const onInstalled = () => {
      markInstalledPwaSession();
      setPwaActive(true);
      setPermission(getNotificationPermissionState());
    };

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        checkState();
      }
    };

    window.addEventListener("appinstalled", onInstalled);
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      window.removeEventListener("appinstalled", onInstalled);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [checkState]);

  const mustBlock = pwaActive && permission !== "granted" && permission !== "unsupported";

  // Lock page scrolling while mandatory gate is active
  useEffect(() => {
    if (!mustBlock) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mustBlock]);

  if (!mustBlock) return null;

  const handleRequestPermission = async () => {
    if (!("Notification" in window)) return;
    setRequesting(true);
    setErrorMsg(null);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === "granted") {
        onEnabled?.();
        void subscribeCurrentDeviceToPush(isAuthenticated).catch(() => {});
      } else if (result === "denied") {
        setErrorMsg("Bạn vừa chọn chặn thông báo. Vui lòng bật lại quyền thông báo theo hướng dẫn bên dưới.");
      } else {
        setErrorMsg("Ứng dụng cần bạn nhấn Cho phép (Allow) trên hộp thoại của trình duyệt để tiếp tục.");
      }
    } catch {
      setErrorMsg("Không thể gửi yêu cầu cấp quyền thông báo. Vui lòng thử lại.");
    } finally {
      setRequesting(false);
    }
  };

  const handleRecheck = async () => {
    const current = getNotificationPermissionState();
    setPermission(current);
    if (current === "granted") {
      await subscribeCurrentDeviceToPush(isAuthenticated);
      onEnabled?.();
    } else {
      setErrorMsg("Trình duyệt vẫn đang chặn thông báo. Hãy bật lại quyền Thông báo cho trang này rồi thử lại.");
    }
  };

  const unblockSteps =
    platform === "ios"
      ? [
          "Mở Cài đặt (Settings) trên iPhone/iPad → Thông báo (Notifications).",
          "Chọn ứng dụng Bếp Bánh Cô Tiên (hoặc Bếp Cô Tiên) → bật Cho phép thông báo (Allow Notifications).",
          "Quay lại ứng dụng và nhấn nút Kiểm tra lại bên dưới.",
        ]
      : platform === "android"
      ? [
          "Nhấn giữ biểu tượng ứng dụng Bếp Bánh Cô Tiên → Thông tin ứng dụng → Thông báo → Bật.",
          "Hoặc mở Chrome → Cài đặt trang web → Thông báo → Cho phép trang Bếp Bánh Cô Tiên.",
          "Quay lại ứng dụng và nhấn nút Kiểm tra lại bên dưới.",
        ]
      : [
          "Nhấn biểu tượng Cài đặt trang web (ổ khóa / thanh trượt) trên thanh tiêu đề ứng dụng.",
          "Chuyển mục Thông báo (Notifications) từ Chặn sang Cho phép (Allow).",
          "Nhấn nút Kiểm tra lại bên dưới (hoặc tải lại ứng dụng).",
        ];

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="pwa-notif-gate-title"
      aria-describedby="pwa-notif-gate-desc"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10083F]/80 backdrop-blur-md p-4"
    >
      <div className="w-full max-w-[460px] rounded-[24px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-[var(--shadow-modal)] space-y-5">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo.png"
              alt="Bếp Bánh Cô Tiên"
              className="h-16 w-16 rounded-full object-contain bg-white shadow-sm"
            />
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#10083F] text-[#F8C9D0] ring-2 ring-white">
              {permission === "denied" ? (
                <ShieldAlert className="h-4 w-4" />
              ) : (
                <BellRing className="h-4 w-4" />
              )}
            </span>
          </div>

          <h2
            id="pwa-notif-gate-title"
            className="font-serif-heading text-2xl sm:text-[26px] font-semibold text-[var(--text-primary)] leading-snug"
          >
            {permission === "denied"
              ? "Thông báo đang bị chặn trên thiết bị"
              : "Bật thông báo để tiếp tục sử dụng ứng dụng"}
          </h2>

          <p
            id="pwa-notif-gate-desc"
            className="text-sm text-[var(--text-secondary)] leading-relaxed"
          >
            {permission === "denied"
              ? "Ứng dụng Bếp Bánh Cô Tiên cần quyền thông báo đẩy để báo ngay khi có đơn hàng mới, cần xác nhận hoặc thay đổi trạng thái."
              : "Lần đầu mở ứng dụng sau khi cài đặt, bạn cần chấp nhận bật thông báo để không bỏ lỡ bất kỳ cập nhật quan trọng nào."}
          </p>
        </div>

        {permission === "denied" ? (
          <div className="rounded-2xl border border-amber-300/60 bg-amber-50/80 dark:bg-amber-950/30 dark:border-amber-700/50 p-4 space-y-2.5 text-left">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
              Hướng dẫn mở lại quyền thông báo
            </div>
            <ol className="list-decimal pl-4 space-y-1.5 text-xs text-amber-950/90 dark:text-amber-100/90 leading-relaxed">
              {unblockSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </div>
        ) : (
          <ul className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/60 p-4 space-y-2 text-xs text-[var(--text-secondary)]">
            {[
              "Đơn hàng mới và yêu cầu xác nhận đơn / đối soát VietQR",
              "Tiến trình 6 chặng làm bánh, sẵn sàng giao và giao thành công",
              "Thông báo hủy đơn, từ chối đơn và cập nhật hoàn tiền",
              "Voucher mới, điểm thưởng, phản hồi đánh giá và báo cáo sự cố",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#7E883B] dark:text-[#D9E496] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        {errorMsg ? (
          <p className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-200">
            {errorMsg}
          </p>
        ) : null}

        {permission === "denied" ? (
          <button
            type="button"
            onClick={handleRecheck}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#10083F] px-6 text-sm font-semibold text-white hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] cursor-pointer dark:bg-[#F6DDE0] dark:text-[#10083F]"
          >
            <RefreshCw className="h-4 w-4" />
            Tôi đã bật quyền — Kiểm tra lại
          </button>
        ) : (
          <button
            type="button"
            disabled={requesting}
            onClick={handleRequestPermission}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#10083F] px-6 text-sm font-semibold text-white hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] disabled:opacity-60 cursor-pointer dark:bg-[#F6DDE0] dark:text-[#10083F]"
          >
            {requesting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <BellRing className="h-4 w-4" />
            )}
            Chấp nhận và bật thông báo
          </button>
        )}

        <p className="text-center text-[11px] text-[var(--text-muted)]">
          Bắt buộc bật thông báo cho ứng dụng PWA · Bếp Bánh Cô Tiên
        </p>
      </div>
    </div>
  );
}
