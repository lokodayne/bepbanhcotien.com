"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Bell,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  User as UserIcon,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { EASE_CALM } from "@/components/ui/MotionWrappers";
import { useApp } from "@/components/providers/AppProviders";
import { formatDateTimeVi } from "@/lib/utils";

type NotifItem = {
  id: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
};

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const reduced = useReducedMotion();
  const { user, cartCount, refreshUser, refreshCart, toast } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/notifications?limit=8", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setNotifs(d.items || []);
        setUnreadCount(d.unreadCount || 0);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications();
      const onLivePush = () => loadNotifications();
      window.addEventListener("bbct:notification", onLivePush);
      return () => window.removeEventListener("bbct:notification", onLivePush);
    } else {
      setNotifs([]);
      setUnreadCount(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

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

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    await refreshCart();
    toast("Bạn đã đăng xuất khỏi tài khoản.", "info");
    router.push("/");
  };

  // Focused 5-item primary navigation (Apple HIG & Minimalism: clear, uncrowded)
  const navLinks = [
    { href: "/", label: "Trang chủ" },
    { href: "/menu", label: "Thực đơn" },
    { href: "/orders", label: "Đơn hàng" },
    { href: "/policies", label: "Chính sách" },
    { href: "/contact", label: "Liên hệ" },
  ];

  const isStaff = user && ["FOUNDER", "ADMIN", "STAFF"].includes(user.role);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--surface-page)]/94 backdrop-blur-md no-print">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <BrandLogo size="sm" />

        <nav className="hidden lg:flex items-center gap-1 shrink-0" aria-label="Điều hướng chính">
          {navLinks.map((l) => {
            const active =
              l.href === "/" ? pathname === "/" : pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`relative whitespace-nowrap rounded-full px-4 py-2 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F] ${
                  active
                    ? "text-[#10083F]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active ? (
                  reduced ? (
                    <span className="absolute inset-0 rounded-full bg-[#F6DDE0]" aria-hidden="true" />
                  ) : (
                    <motion.span
                      layoutId="site-nav-active-pill"
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#F6DDE0]"
                      aria-hidden="true"
                    />
                  )
                ) : null}
                <span className="relative z-10">{l.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/cart"
            aria-label="Mở giỏ hàng"
            className="relative inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] px-4 text-[14.5px] font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] active:scale-[0.98] transition-[transform,background-color] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F]"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            <span className="hidden sm:inline">Giỏ hàng</span>
            {cartCount > 0 ? (
              <span
                key={cartCount}
                className="animate-badge-pop inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#10083F] px-1.5 text-[11px] font-bold text-white tabular-nums dark:bg-[#F6DDE0] dark:text-[#10083F]"
              >
                {cartCount}
              </span>
            ) : null}
          </Link>

          {user ? (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    if (!notifOpen) loadNotifications();
                  }}
                  aria-label="Mở thông báo"
                  aria-expanded={notifOpen}
                  className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)] active:scale-[0.97] transition-[transform,background-color] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F]"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadCount > 0 ? (
                    <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  ) : null}
                </button>

                <AnimatePresence>
                  {notifOpen ? (
                    <motion.div
                      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
                      transition={{ duration: reduced ? 0 : 0.16, ease: EASE_CALM }}
                      className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--shadow-modal)] p-4 z-50"
                    >
                      <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
                        <span className="font-bold text-[15px]">Thông báo</span>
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
                      <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)]">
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
                                    if (!n.isRead) markRead(n.id);
                                    setNotifOpen(false);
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
                              <p className="mt-1 text-xs text-[var(--text-secondary)]">{n.body}</p>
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

              {isStaff ? (
                <Link
                  href="/founder"
                  className="hidden sm:inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F6DDE0] border border-[#EABAC2] px-4 text-sm font-bold text-[#10083F] hover:bg-[#F8C9D0] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Quản trị
                </Link>
              ) : null}

              <Link
                href="/dashboard"
                className="hidden sm:inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] px-4 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
              >
                <UserIcon className="h-4 w-4" />
                <span className="max-w-[120px] truncate">{user.name}</span>
              </Link>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <Link
                href="/login"
                className="inline-flex h-11 items-center whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] px-4.5 text-[14.5px] font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="inline-flex h-11 items-center whitespace-nowrap rounded-full bg-[#10083F] px-5 text-[14.5px] font-bold text-white hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] dark:bg-[#F6DDE0] dark:text-[#10083F]"
              >
                Đăng ký
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Đóng danh mục" : "Mở danh mục"}
            aria-expanded={mobileOpen}
            className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: reduced ? 0 : 0.18, ease: EASE_CALM }}
            className="lg:hidden border-t border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-4 space-y-1.5"
          >
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[44px] items-center rounded-xl px-4 text-[15.5px] font-semibold transition-colors ${
                  pathname === l.href
                    ? "bg-[#F6DDE0] text-[#10083F]"
                    : "text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                {l.label}
              </Link>
            ))}

            <div className="pt-3 mt-2 border-t border-[var(--border-subtle)] space-y-1.5">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 text-[15.5px] font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    <LayoutDashboard className="h-4 w-4" /> Tổng quan ({user.name})
                  </Link>
                  <Link
                    href="/vouchers"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 text-[15.5px] font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    <Ticket className="h-4 w-4" /> Mã giảm giá của tôi
                  </Link>
                  <Link
                    href="/orders"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 text-[15.5px] font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    <Package className="h-4 w-4" /> Đơn hàng của tôi
                  </Link>
                  <Link
                    href="/account/settings"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 text-[15.5px] font-semibold hover:bg-[var(--surface-muted)]"
                  >
                    <Settings className="h-4 w-4" /> Cài đặt tài khoản
                  </Link>
                  {isStaff ? (
                    <Link
                      href="/founder"
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[44px] items-center gap-2.5 rounded-xl bg-[#F6DDE0] text-[#10083F] px-4 text-[15.5px] font-bold"
                    >
                      <ShieldCheck className="h-4 w-4" /> Trang quản trị cửa hàng
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-4 text-[15.5px] font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" /> Đăng xuất
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-12 items-center justify-center rounded-full border border-[var(--border-strong)] text-[15px] font-bold"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex h-12 items-center justify-center rounded-full bg-[#10083F] text-white text-[15px] font-bold"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
