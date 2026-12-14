"use client";

import React from "react";
import Link from "next/link";
import {
  Award,
  Cake,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import type { FluentaNavLink } from "./types";

function SidebarIcon({ icon }: { icon: FluentaNavLink["icon"] }) {
  const cls = "h-[20px] w-[20px] shrink-0";
  switch (icon) {
    case "home":
      return <Home className={cls} />;
    case "cake":
      return <Cake className={cls} />;
    case "overview":
      return <LayoutDashboard className={cls} />;
    case "grid":
      return <LayoutGrid className={cls} />;
    case "orders":
      return <Package className={cls} />;
    case "ticket":
      return <Ticket className={cls} />;
    case "award":
      return <Award className={cls} />;
    case "settings":
      return <Settings className={cls} />;
    default:
      return <ShieldCheck className={cls} />;
  }
}

interface FluentaSidebarProps {
  links: FluentaNavLink[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export function FluentaSidebar({
  links,
  mobileOpen,
  onCloseMobile,
  onLogout,
}: FluentaSidebarProps) {
  const inner = (
    <div className="flex h-full flex-col gap-6 px-[18px] py-[26px]">
      <div className="flex items-center justify-between gap-2 px-1">
        <BrandLogo size="sm" href="/" />
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng thanh điều hướng"
          className="flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--fl-border)] text-[var(--fl-ink)] cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Điều hướng trang tổng quan" className="flex flex-col gap-1.5">
        {links.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            onClick={onCloseMobile}
            className={`flex min-h-[46px] items-center gap-3.5 rounded-[14px] px-3.5 text-[14.5px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F] ${
              item.active
                ? "bg-[var(--fl-pastel-pink)] text-[var(--fl-ink)] border-[1.5px] border-[var(--fl-pastel-pink-border)]"
                : "text-[var(--fl-ink-2)] border-[1.5px] border-transparent hover:bg-[var(--surface-muted)] hover:text-[var(--fl-ink)]"
            }`}
          >
            <SidebarIcon icon={item.icon} />
            <span className="truncate">{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-auto pt-4 border-t border-[var(--fl-border)]">
        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-[14px] px-3.5 text-[14.5px] font-bold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
        >
          <LogOut className="h-[19px] w-[19px] shrink-0" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky 260px Left Sidebar (Full-Height Hairline like Fluenta) */}
      <aside className="hidden lg:block w-[260px] shrink-0 self-stretch bg-[var(--fl-sidebar)] border-r border-[var(--fl-border)]">
        <div className="sticky top-0 h-screen overflow-y-auto">{inner}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#10083F]/30 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[275px] max-w-[85vw] bg-[var(--fl-sidebar)] border-r border-[var(--fl-border)] shadow-2xl h-full overflow-y-auto">
            {inner}
          </aside>
        </div>
      ) : null}
    </>
  );
}
