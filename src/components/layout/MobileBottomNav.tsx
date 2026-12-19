"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cake, Coins, Home, Package, ShoppingBag, User } from "lucide-react";
import "@/components/ux/motion60.css";
import { useApp } from "@/components/providers/AppProviders";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { user, cartCount, openCartDrawer } = useApp();

  const items = [
    { href: "/", label: "Trang chủ", icon: Home, type: "link" as const },
    { href: "/menu", label: "Thực đơn", icon: Cake, type: "link" as const },
    { href: "/cart", label: "Giỏ hàng", icon: ShoppingBag, type: "cart" as const },
    { href: "/orders", label: "Đơn hàng", icon: Package, type: "link" as const },
    user
      ? { href: "/rewards", label: "Ví xu", icon: Coins, type: "coins" as const }
      : { href: "/login", label: "Đăng nhập", icon: User, type: "link" as const },
  ];

  const coins = user?.rewardPoints ?? 0;

  return (
    <nav
      aria-label="Thanh điều hướng ứng dụng"
      className="fixed bottom-0 inset-x-0 z-35 lg:hidden border-t border-[var(--border-subtle)] bg-[var(--surface-card)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] no-print"
    >
      <div className="grid grid-cols-5 h-16 max-w-lg mx-auto px-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          if (item.type === "cart") {
            return (
              <button
                key={item.href}
                type="button"
                onClick={openCartDrawer}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
                  active
                    ? "text-[#10083F] dark:text-[#F8C9D0]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" />
                  {cartCount > 0 ? (
                    <span className="animate-badge-pop absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10083F] px-1 text-[10px] font-extrabold text-white dark:bg-[#F6DDE0] dark:text-[#10083F]">
                      {cartCount}
                    </span>
                  ) : null}
                </span>
                <span>{item.label}</span>
              </button>
            );
          }

          if (item.type === "coins") {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={`Ví TiênCoins: ${coins.toLocaleString("vi-VN")} xu, 1 xu bằng 1 đồng`}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
                  active ? "text-[#B8780A] dark:text-[#FBD89B]" : "text-[#C08A27] dark:text-[#D9B570]"
                }`}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute top-1 h-1 w-6 rounded-full bg-[#D97706]"
                  />
                ) : null}
                <Coins className="h-5 w-5" />
                <span className="tabular-nums font-extrabold">
                  {coins > 9999 ? `${Math.floor(coins / 1000)}k` : coins.toLocaleString("vi-VN")} xu
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
                active
                  ? "text-[#10083F] dark:text-[#F8C9D0]"
                  : "text-[var(--text-muted)]"
              }`}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute top-1 h-1 w-6 rounded-full bg-[#10083F] dark:bg-[#F8C9D0]"
                />
              ) : null}
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
