"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  Cake,
  FileText,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Package,
  Settings,
  Shield,
  Sparkles,
  Ticket,
  UserCog,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Skeleton } from "@/components/ui/primitives";
import { NotificationBell } from "@/components/ui/NotificationBell";
import { useApp } from "@/components/providers/AppProviders";
import { CollapsibleSidebar } from "@/components/ux/CollapsibleSidebar";

function roleLabelVi(role: string): string {
  if (role === "FOUNDER") return "Chủ bếp";
  if (role === "ADMIN") return "Quản trị viên";
  if (role === "STAFF") return "Nhân viên";
  return "Khách hàng";
}

export default function FounderLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoading, refreshUser } = useApp();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (!["FOUNDER", "ADMIN", "STAFF"].includes(user.role)) {
      router.replace("/account");
      return;
    }
    if (user.mustChangePassword && pathname !== "/founder/security") {
      router.replace("/founder/security");
    }
  }, [authLoading, user, pathname, router]);

  if (authLoading || !user || !["FOUNDER", "ADMIN", "STAFF"].includes(user.role)) {
    return (
      <div className="p-8 max-w-6xl mx-auto">
        <Skeleton className="h-[500px] w-full" />
      </div>
    );
  }

  const navItems = [
    { href: "/founder", label: "Tổng quan cửa hàng", icon: LayoutDashboard, exact: true },
    { href: "/dashboards", label: "Danh sách bảng", icon: LayoutGrid },
    { href: "/founder/orders", label: "Đơn hàng & Mã QR", icon: Package },
    { href: "/founder/products", label: "Thực đơn & Hình ảnh", icon: Cake },
    { href: "/founder/customers", label: "Khách hàng", icon: Users },
    { href: "/founder/rewards", label: "Điểm thưởng", icon: Award },
    { href: "/founder/vouchers", label: "Mã giảm giá", icon: Ticket },
    { href: "/founder/events", label: "100 Sự kiện mua hàng", icon: Sparkles },
    { href: "/founder/issues", label: "Phản hồi & Sự cố", icon: AlertTriangle },
    ...(user.role === "FOUNDER" ? [{ href: "/founder/staff", label: "Nhân sự", icon: UserCog }] : []),
    { href: "/founder/settings", label: "Cài đặt cửa hàng", icon: Settings },
    { href: "/founder/audit-logs", label: "Nhật ký hệ thống", icon: FileText },
    { href: "/founder/security", label: "Bảo mật tài khoản", icon: Shield },
  ];

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--surface-page)] lg:p-4 lg:gap-4">
      {/* Desktop #417 Collapsible Sidebar */}
      <CollapsibleSidebar
        items={navItems}
        pathname={pathname}
        header={
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <BrandLogo size="sm" href="/" />
              <NotificationBell align="left" />
            </div>
            <div className="rounded-2xl border border-[#EABAC2]/60 bg-[#FDF2F4] dark:bg-[var(--surface-muted)] px-3 py-2.5 text-sm">
              <div className="font-bold text-[var(--text-primary)] truncate">{user.name}</div>
              <div className="text-xs font-bold text-[#7A3548] dark:text-[#F8C9D0] mt-0.5">
                {roleLabelVi(user.role)}
              </div>
            </div>
          </div>
        }
        collapsedHeader={
          <Link href="/" className="flex justify-center" aria-label="Về trang chủ">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo.png"
              alt="Bếp Bánh Cô Tiên"
              className="h-10 w-10 rounded-full object-contain bg-white border border-[var(--border-subtle)]"
            />
          </Link>
        }
      />

      {/* Mobile / Tablet Compact Header + Horizontal Scroll Nav */}
      <aside className="w-full lg:hidden shrink-0 bg-[var(--surface-sidebar)] border-b border-[var(--border-subtle)] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo size="sm" href="/" />
          <div className="flex items-center gap-2">
            <NotificationBell align="right" />
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--text-secondary)]"
            >
              <Home className="h-3.5 w-3.5" /> Trang bán
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-50 px-3 text-xs font-bold text-red-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Đăng xuất
            </button>
          </div>
        </div>

        <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label="Điều hướng quản trị">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/founder" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[40px] items-center gap-2 rounded-[14px] px-3 py-1.5 text-[13.5px] font-bold shrink-0 border transition-colors ${
                  active
                    ? "bg-[#F6DDE0] border-[#EABAC2] text-[#10083F]"
                    : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 p-5 sm:p-6 overflow-y-auto max-w-7xl">{children}</main>
    </div>
  );
}
