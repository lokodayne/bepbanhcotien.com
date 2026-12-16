"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bell, BellRing } from "lucide-react";
import { EASE_CALM } from "@/components/ui/MotionWrappers";
import { useApp } from "@/components/providers/AppProviders";
import { formatDateTimeVi } from "@/lib/utils";
import {
  getNotificationPermissionState,
  subscribeCurrentDeviceToPush,
} from "@/lib/pwa-push";

type NotifItem = {
  id: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
};

export function NotificationBell({ align = "right" }: { align?: "left" | "right" }) {
  const { user, toast } = useApp();
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [permState, setPermState] = useState<NotificationPermission | "unsupported">("granted");

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/notifications?limit=15", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setNotifs(d.items || []);
        setUnreadCount(d.unreadCount || 0);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    setPermState(getNotificationPermissionState());
    if (!user) {
      setNotifs([]);
      setUnreadCount(0);
      return;
    }
    loadNotifications();
    const onLive = () => {
      void loadNotifications();
    };
    window.addEventListener("bbct:notification", onLive);
    return () => window.removeEventListener("bbct:notification", onLive);
  }, [user, loadNotifications]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      window.removeEventListener("pointerdown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  if (!user) return null;

  const markRead = async (id: string) => {
    await fetch(`/api/notifications/${id}/read`, { method: "POST" });
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllRead = async () => {
    await fetch("/api/notifications/read-all", { method: "POST" });
    setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const enablePushNow = async () => {
    if (!("Notification" in window)) return;
    const res = await Notification.requestPermission();
    setPermState(res);
    if (res === "granted") {
      await subscribeCurrentDeviceToPush(true);
      toast("Đã bật thông báo đẩy trên thiết bị này.", "success");
    } else {
      toast("Bạn cần cho phép quyền Thông báo trong cài đặt trình duyệt.", "error");
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        aria-label="Mở thông báo"
        aria-expanded={open}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)] active:scale-[0.97] transition-[transform,background-color] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F]"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white tabular-nums">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: reduced ? 0 : 0.14, ease: EASE_CALM }}
            className={`absolute ${
              align === "left" ? "left-0" : "right-0"
            } mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--shadow-modal)] p-4 z-50`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <span className="font-bold text-[15px] text-[var(--text-primary)]">
                Thông báo {unreadCount > 0 ? `(${unreadCount})` : ""}
              </span>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-[#10083F] dark:text-[#F8C9D0] hover:underline cursor-pointer"
                >
                  Đánh dấu đã đọc hết
                </button>
              ) : null}
            </div>

            {permState !== "granted" && permState !== "unsupported" ? (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-2.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-amber-950 dark:text-amber-100 font-medium">
                  Bật thông báo đẩy để nhận tin ngay lập tức.
                </span>
                <button
                  type="button"
                  onClick={enablePushNow}
                  className="inline-flex items-center gap-1 rounded-full bg-[#10083F] px-2.5 py-1 text-[11px] font-bold text-white shrink-0 cursor-pointer"
                >
                  <BellRing className="h-3 w-3" /> Bật ngay
                </button>
              </div>
            ) : null}

            <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-subtle)] mt-1">
              {notifs.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                  Hiện chưa có thông báo mới.
                </p>
              ) : (
                notifs.map((n) => (
                  <div
                    key={n.id}
                    className={`py-3 text-sm ${
                      n.isRead ? "opacity-75" : "bg-[#F6DDE0]/25 -mx-2 px-2 rounded-xl"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={n.linkUrl || "/dashboard"}
                        onClick={() => {
                          if (!n.isRead) void markRead(n.id);
                          setOpen(false);
                        }}
                        className="font-bold text-[var(--text-primary)] hover:underline"
                      >
                        {n.title}
                      </Link>
                      {!n.isRead ? (
                        <button
                          type="button"
                          onClick={() => markRead(n.id)}
                          className="text-xs font-semibold text-[#10083F] dark:text-[#F8C9D0] shrink-0 cursor-pointer"
                        >
                          Đã đọc
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                      {n.body}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      {formatDateTimeVi(n.createdAt)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
