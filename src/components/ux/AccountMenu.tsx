/* Lucian UX/UI Prompt #408 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#408 */
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Coins,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
  TicketPercent,
  User,
} from "lucide-react";
import "./u408.css";
import type { SessionUser } from "@/components/providers/AppProviders";

interface AccountMenuProps {
  user: SessionUser;
  onLoggedOut: () => Promise<void>;
}

export function AccountMenu({ user, onLoggedOut }: AccountMenuProps) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);

  const isStaff =
    user.role === "FOUNDER" || user.role === "ADMIN" || user.role === "STAFF";
  const initials = (user.name || "K")
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    await onLoggedOut();
    router.push("/");
  };

  const links = [
    { href: "/account", label: "Hồ sơ cá nhân", icon: User },
    { href: "/orders", label: "Đơn hàng của tôi", icon: Package },
    { href: "/rewards", label: "Điểm danh nhận xu", icon: Coins },
    { href: "/vouchers", label: "Mã giảm giá", icon: TicketPercent },
    { href: "/account/settings", label: "Cài đặt tài khoản", icon: Settings },
    { href: "/contact", label: "Trợ giúp & Liên hệ", icon: HelpCircle },
  ];

  return (
    <div ref={rootRef} className={`u408 ${open ? "is-open" : ""}`}>
      <button
        type="button"
        className="u408-trig"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Mở trình đơn tài khoản"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="u408-av">
          {initials}
          <span className="u408-dot" aria-hidden="true" />
        </span>
        <span className="u408-name">{user.name}</span>
      </button>

      <div className="u408-pop" role="menu" aria-label="Tài khoản của bạn">
        <div className="u408-hd">
          <p className="u408-hd-n">{user.name}</p>
          <p className="u408-hd-s">{user.phone || user.email}</p>
        </div>

        <Link
          href="/rewards"
          role="menuitem"
          className="mx-2 mb-1 flex items-center justify-between gap-2 rounded-xl bg-[#FFF4E0] px-3 py-2.5 text-[13.5px] font-bold text-[#8A5A09] hover:bg-[#FFEFD4] dark:bg-[#3A2E16] dark:text-[#FBD89B] dark:hover:bg-[#45371B]"
          onClick={() => setOpen(false)}
        >
          <span className="flex items-center gap-2">
            <Coins className="h-4 w-4" />
            Ví TiênCoins
          </span>
          <span className="tabular-nums font-extrabold">
            {user.rewardPoints.toLocaleString("vi-VN")} xu
          </span>
        </Link>

        {isStaff && (
          <>
            <Link
              href="/founder"
              role="menuitem"
              className="u408-item"
              style={{ "--d": "20ms" } as React.CSSProperties}
              onClick={() => setOpen(false)}
            >
              <ShieldCheck className="h-4 w-4 text-[var(--color-navy)] dark:text-[#F6DDE0]" />
              <span>Quản trị Bếp Bánh</span>
            </Link>
            <Link
              href="/founder/orders"
              role="menuitem"
              className="u408-item"
              style={{ "--d": "40ms" } as React.CSSProperties}
              onClick={() => setOpen(false)}
            >
              <LayoutDashboard className="h-4 w-4 text-[var(--text-muted)]" />
              <span>Quản lý đơn hàng</span>
            </Link>
            <div className="u408-sep" />
          </>
        )}

        {links.map((item, idx) => {
          const Icon = item.icon;
          const delay = `${(idx + 1) * 28}ms`;
          return (
            <Link
              key={item.href}
              href={item.href}
              role="menuitem"
              className="u408-item"
              style={{ "--d": delay } as React.CSSProperties}
              onClick={() => setOpen(false)}
            >
              <Icon className="h-4 w-4 text-[var(--text-muted)]" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="u408-sep" />

        <button
          type="button"
          role="menuitem"
          className="u408-item is-danger"
          style={{ "--d": "190ms" } as React.CSSProperties}
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );
}
