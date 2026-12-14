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
  Ticket,
  UserCog,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Skeleton } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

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
    { href: "/founder", label: "Tổng quan cửa hàng", icon: LayoutDashboard },
    { href: "/dashboards", label: "Danh sách bảng", icon: LayoutGrid },
    { href: "/founder/orders", label: "Đơn hàng & Mã QR", icon: Package },
    { href: "/founder/products", label: "Thực đơn & Hình ảnh", icon: Cake },
    { href: "/founder/customers", label: "Khách hàng", icon: Users },
    { href: "/founder/rewards", label: "Điểm thưởng", icon: Award },
    { href: "/founder/vouchers", label: "Mã giảm giá", icon: Ticket },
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
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--surface-page)]">
      {/* Light Pastel Accessible Sidebar (ScreenBench + Fluenta Harmony) */}
      <aside className="w-full lg:w-[264px] shrink-0 bg-[var(--surface-sidebar)] border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] p-5 flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <BrandLogo size="sm" href="/" />
        </div>

        <div className="rounded-2xl border border-[#EABAC2]/60 bg-[#FDF2F4] dark:bg-[var(--surface-muted)] px-3.5 py-3 text-sm">
          <div className="font-bold text-[var(--text-primary)] truncate">{user.name}</div>
          <div className="text-xs font-bold text-[#7A3548] dark:text-[#F8C9D0] mt-0.5">
            {roleLabelVi(user.role)}
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0" aria-label="Điều hướng quản trị">
          {navItems.map((item) => {
            const active = pathname === item.href || (item.href !== "/founder" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[44px] items-center gap-3 rounded-[14px] px-3.5 py-2 text-[14px] font-bold shrink-0 border transition-colors ${
                  active
                    ? "bg-[#F6DDE0] border-[#EABAC2] text-[#10083F]"
                    : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden lg:flex flex-col gap-1.5 pt-3 border-t border-[var(--border-subtle)]">
          <Link
            href="/"
            className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3.5 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
          >
            <Home className="h-4 w-4" /> Về trang bán hàng
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[42px] items-center gap-2.5 rounded-xl px-3.5 text-sm font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Đăng xuất
          </button>
        </div>
      </aside>

      <main className="flex-1 p-5 sm:p-8 overflow-y-auto max-w-7xl">{children}</main>
    </div>
  );
}
