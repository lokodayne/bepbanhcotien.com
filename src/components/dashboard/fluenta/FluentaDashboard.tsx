"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BadgeCheck,
  Cake,
  CheckCircle2,
  Clock,
  Menu,
  Package,
  Pencil,
  RefreshCw,
  Ticket,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Skeleton } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";
import { formatDateVi, formatVnd } from "@/lib/utils";
import {
  buildFluentaNavLinks,
  buildFluentaPromo,
  buildFluentaQuickActions,
  buildFluentaStats,
  getInitials,
  orderStatusVi,
  roleLabelVi,
} from "./buildFluentaData";
import { FluentaSidebar } from "./FluentaSidebar";
import { FluentaRightRail } from "./FluentaRightRail";
import type { DashboardSummaryData, FluentaMode, FluentaStatCard } from "./types";

const STAT_TONE: Record<FluentaStatCard["tone"], string> = {
  pink: "bg-[var(--fl-pastel-pink)] text-[#10083F] dark:text-[#F8C9D0]",
  peach: "bg-[var(--fl-pastel-peach)] text-[#9A4B1A] dark:text-[#FCD34D]",
  sage: "bg-[var(--fl-pastel-sage)] text-[#3B4412] dark:text-[#D9E496]",
  lavender: "bg-[var(--fl-pastel-lavender)] text-[#4C1D95] dark:text-[#DDD6FE]",
};

function StatIcon({ icon }: { icon: FluentaStatCard["icon"] }) {
  const cls = "h-5 w-5";
  switch (icon) {
    case "wallet":
      return <Wallet className={cls} />;
    case "ticket":
      return <Ticket className={cls} />;
    case "package":
      return <Package className={cls} />;
    case "award":
      return <Award className={cls} />;
    case "clock":
      return <Clock className={cls} />;
    case "check":
      return <CheckCircle2 className={cls} />;
    default:
      return <Users className={cls} />;
  }
}

export function FluentaDashboard({
  initialMode = "customer",
  embeddedInFounder = false,
}: {
  initialMode?: FluentaMode;
  embeddedInFounder?: boolean;
}) {
  const router = useRouter();
  const { toast, refreshUser, refreshCart } = useApp();

  const [data, setData] = useState<DashboardSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mode, setMode] = useState<FluentaMode>(initialMode);
  const [showPromo, setShowPromo] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const loadSummary = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard/summary", { cache: "no-store" });
      if (res.ok) {
        const json: DashboardSummaryData = await res.json();
        setData(json);
        if (!json.admin) {
          setMode("customer");
        }
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    await refreshCart();
    toast("Bạn đã đăng xuất khỏi tài khoản.", "info");
    router.push("/");
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast(`Đã sao chép mã giảm giá "${code}"`, "success");
    } catch {
      toast(`Mã giảm giá: ${code}`, "info");
    }
  };

  if (loading) {
    return (
      <div className="fluenta-shell min-h-screen p-6 sm:p-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <Skeleton className="h-[190px] w-full rounded-[20px]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-28 rounded-[16px]" />
            <Skeleton className="h-28 rounded-[16px]" />
            <Skeleton className="h-28 rounded-[16px]" />
            <Skeleton className="h-28 rounded-[16px]" />
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="fluenta-shell min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md rounded-[20px] border border-[var(--fl-border)] bg-[var(--fl-surface)] p-8 text-center space-y-4">
          <h1 className="text-xl font-extrabold">Chưa tải được dữ liệu tổng quan</h1>
          <p className="text-sm text-[var(--fl-muted)]">
            Vui lòng bấm tải lại hoặc đăng nhập lại để xem thông tin chi tiêu và mã giảm giá.
          </p>
          <button
            type="button"
            onClick={() => loadSummary(true)}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#10083F] px-6 text-sm font-bold text-white cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" /> Tải lại
          </button>
        </div>
      </div>
    );
  }

  const isStaff = Boolean(data.admin);
  const activeMode: FluentaMode = isStaff ? mode : "customer";
  const navLinks = buildFluentaNavLinks(isStaff);
  const stats = buildFluentaStats(data, activeMode);
  const promo = buildFluentaPromo(data, activeMode);
  const quickActions = buildFluentaQuickActions(activeMode);

  return (
    <div
      className={`fluenta-shell ${
        embeddedInFounder ? "rounded-[24px] p-1" : "min-h-screen flex flex-col lg:flex-row"
      }`}
    >
      {/* Mobile Header Bar (only when not embedded in FounderLayout) */}
      {!embeddedInFounder ? (
        <header className="flex lg:hidden items-center justify-between gap-3 h-16 px-4 bg-[var(--fl-sidebar)] border-b border-[var(--fl-border)] sticky top-0 z-30">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Mở thanh điều hướng"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--fl-border)] text-[var(--fl-ink)] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandLogo size="sm" href="/" />
          <button
            type="button"
            onClick={() => loadSummary(true)}
            disabled={refreshing}
            aria-label="Làm mới số liệu"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--fl-border)] text-[var(--fl-ink)] cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
        </header>
      ) : null}

      {/* Fluenta Left 260px Sidebar */}
      {!embeddedInFounder ? (
        <FluentaSidebar
          links={navLinks}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          onLogout={handleLogout}
        />
      ) : null}

      {/* Main 2-Column Fluenta Area (Center minmax(0,1fr) + Right 340px Rail) */}
      <div
        className={`flex-1 min-w-0 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-7 items-start ${
          embeddedInFounder ? "" : "px-4 sm:px-8 lg:px-10 py-6 sm:py-8 max-w-[1220px] mx-auto w-full"
        }`}
      >
        {/* Center Column */}
        <section className="flex flex-col gap-6 min-w-0">
          {/* 1. Fluenta Soft Pastel Cover Banner + Centered Circular Avatar + Edit Action */}
          <div
            className="relative h-[185px] sm:h-[200px] rounded-[20px] border border-[var(--fl-pastel-pink-border)] overflow-hidden flex items-end justify-center"
            style={{
              background:
                "radial-gradient(circle at 20% 25%, rgba(255, 255, 255, 0.72) 0%, transparent 45%), radial-gradient(circle at 82% 20%, rgba(255, 243, 232, 0.85) 0%, transparent 48%), linear-gradient(135deg, #F6DDE0 0%, #FCE7EA 52%, #FFF3E8 100%)",
            }}
          >
            <div className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-white/92 border border-[#10083F]/10 px-3.5 py-1.5 text-xs font-extrabold text-[#10083F] shadow-2xs">
              <span>{roleLabelVi(data.user.role)}</span>
            </div>

            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadSummary(true)}
                disabled={refreshing}
                aria-label="Cập nhật số liệu mới nhất"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 border border-[#10083F]/10 text-[#10083F] shadow-xs hover:scale-105 transition-transform cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
              </button>
              <Link
                href="/account/settings"
                aria-label="Chỉnh sửa hồ sơ tài khoản"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 border border-[#10083F]/10 text-[#10083F] shadow-xs hover:scale-105 transition-transform"
              >
                <Pencil className="h-4 w-4" />
              </Link>
            </div>

            <div className="h-[126px] w-[126px] translate-y-2 rounded-full border-4 border-white bg-white shadow-md overflow-hidden flex items-center justify-center">
              {data.user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={data.user.avatarUrl}
                  alt={data.user.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-3xl font-extrabold text-[#10083F]">
                  {getInitials(data.user.name)}
                </span>
              )}
            </div>
          </div>

          {/* 2. Fluenta Identity Block + Customer/Admin Mode Switcher */}
          <div className="pb-5 border-b border-[var(--fl-border)] flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[26px] sm:text-[28px] font-extrabold leading-tight text-[var(--fl-ink)]">
                  {data.user.name}
                </h1>
              </div>
              <p className="text-[14.5px] font-medium text-[var(--fl-muted)]">{data.user.email}</p>
              {data.user.createdAt ? (
                <p className="text-[14px] text-[var(--fl-muted)]">
                  Tham gia từ {formatDateVi(data.user.createdAt)}
                </p>
              ) : null}
              <div className="pt-1.5 flex flex-wrap items-center gap-4 text-[14.5px] font-bold">
                {activeMode === "admin" && data.admin ? (
                  <>
                    <Link href="/founder/orders" className="text-[var(--fl-ink)] hover:underline tabular-nums">
                      <span className="text-[#9C3B55] dark:text-[#F8C9D0]">{data.admin.totalOrders}</span>{" "}
                      đơn toàn cửa hàng
                    </Link>
                    <Link href="/founder/products" className="text-[var(--fl-ink)] hover:underline tabular-nums">
                      <span className="text-[#5C6621] dark:text-[#D9E496]">{data.admin.totalProductsCount}</span>{" "}
                      món trong thực đơn
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/orders" className="text-[var(--fl-ink)] hover:underline tabular-nums">
                      <span className="text-[#9C3B55] dark:text-[#F8C9D0]">{data.customer.totalOrders}</span>{" "}
                      đơn hàng
                    </Link>
                    <Link href="/vouchers" className="text-[var(--fl-ink)] hover:underline tabular-nums">
                      <span className="text-[#5C6621] dark:text-[#D9E496]">{data.customer.usableVouchersCount}</span>{" "}
                      mã giảm giá còn dùng
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {!isStaff ? (
                <div
                  title="Tài khoản đang hoạt động"
                  className="hidden sm:flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--fl-border)] bg-[var(--fl-surface)] shadow-2xs text-[#5C6621]"
                >
                  <BadgeCheck className="h-5 w-5" />
                </div>
              ) : null}
              {isStaff ? (
                <div
                  role="group"
                  aria-label="Chọn chế độ xem"
                  className="inline-flex items-center rounded-2xl border border-[var(--fl-border)] bg-[var(--fl-surface)] p-1 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setMode("admin")}
                    className={`min-h-[40px] rounded-xl px-4 text-sm font-bold transition-colors cursor-pointer ${
                      activeMode === "admin"
                        ? "bg-[var(--fl-pastel-pink)] text-[var(--fl-ink)]"
                        : "text-[var(--fl-muted)] hover:text-[var(--fl-ink)]"
                    }`}
                  >
                    Quản trị cửa hàng
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("customer")}
                    className={`min-h-[40px] rounded-xl px-4 text-sm font-bold transition-colors cursor-pointer ${
                      activeMode === "customer"
                        ? "bg-[var(--fl-pastel-pink)] text-[var(--fl-ink)]"
                        : "text-[var(--fl-muted)] hover:text-[var(--fl-ink)]"
                    }`}
                  >
                    Cá nhân của tôi
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* 3. Fluenta Dismissible Soft-Peach Highlight Card */}
          {showPromo ? (
            <div className="relative rounded-[20px] border border-[var(--fl-pastel-peach-border)] bg-[var(--fl-pastel-peach)] px-6 py-5 sm:px-7 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <button
                type="button"
                onClick={() => setShowPromo(false)}
                aria-label="Đóng thẻ gợi ý"
                className="absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full text-[var(--fl-muted)] hover:bg-black/5 hover:text-[var(--fl-ink)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="space-y-2.5 pr-6 max-w-lg">
                <h2 className="text-[19px] sm:text-[20px] font-extrabold leading-snug text-[var(--fl-ink)]">
                  {promo.title}
                </h2>
                <p className="text-[14.5px] leading-relaxed text-[var(--fl-ink-2)]">
                  {promo.subtitle}
                </p>
                <div className="pt-1">
                  <Link
                    href={promo.ctaHref}
                    className="fluenta-btn-3d inline-flex min-h-[44px] items-center justify-center rounded-[14px] bg-[var(--fl-cta-warm)] px-6 text-[14px] font-extrabold uppercase tracking-[0.04em] text-white"
                  >
                    {promo.ctaLabel}
                  </Link>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="hidden sm:flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/90 border border-[var(--fl-pastel-peach-border)] shadow-xs"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/logo.png"
                  alt=""
                  className="h-12 w-12 rounded-full object-contain"
                />
              </div>
            </div>
          ) : null}

          {/* 4. Fluenta 2×2 Statistics Grid (Real PostgreSQL Metrics) */}
          <div className="space-y-4">
            <h2 className="text-[21px] font-extrabold text-[var(--fl-ink)]">
              {activeMode === "admin" ? "Thống kê cửa hàng" : "Thống kê của bạn"}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stats.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="interactive-card group relative flex items-center gap-4 rounded-[16px] border border-[var(--fl-border)] bg-[var(--fl-surface)] p-5 shadow-[var(--shadow-card)] hover:border-[var(--fl-pastel-pink-border)] focus-visible:outline-2 focus-visible:outline-[#10083F]"
                >
                  {item.badge ? (
                    <span className="absolute -top-2.5 right-4 rounded-md bg-[#E2854B] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.06em] text-white shadow-2xs">
                      {item.badge}
                    </span>
                  ) : null}

                  <span
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] ${STAT_TONE[item.tone]}`}
                  >
                    <StatIcon icon={item.icon} />
                  </span>

                  <div className="min-w-0">
                    <div className="text-[21px] sm:text-[22px] font-extrabold leading-tight text-[var(--fl-ink)] tabular-nums truncate">
                      {item.value}
                    </div>
                    <div className="mt-0.5 text-[14.5px] font-bold text-[var(--fl-ink-2)]">
                      {item.label}
                    </div>
                    <div className="text-xs text-[var(--fl-muted)] mt-0.5 truncate">
                      {item.sublabel}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* 5. Fluenta Bottom Section (Real Recent Orders or Real Top Products — Zero Fake Trophies) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-[21px] font-extrabold text-[var(--fl-ink)]">
                {activeMode === "admin" ? "Món bánh bán chạy" : "Đơn hàng gần đây"}
              </h2>
              <Link
                href={activeMode === "admin" ? "/founder/products" : "/orders"}
                className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-[#9C3B55] dark:text-[#F8C9D0] hover:underline"
              >
                Xem tất cả
              </Link>
            </div>

            {activeMode === "admin" && data.admin ? (
              data.admin.topProducts.length === 0 ? (
                <div className="rounded-[18px] border border-dashed border-[var(--fl-border-strong)] bg-[var(--fl-surface)] p-7 text-center space-y-2">
                  <p className="text-[15.5px] font-bold text-[var(--fl-ink)]">
                    Chưa có thống kê món bán chạy
                  </p>
                  <p className="text-sm text-[var(--fl-muted)]">
                    Danh sách sẽ tự động cập nhật khi cửa hàng phát sinh đơn đặt hàng thực tế.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {data.admin.topProducts.slice(0, 4).map((prod, idx) => (
                    <div
                      key={prod.productId}
                      className="rounded-[16px] border border-[var(--fl-border)] bg-[var(--fl-surface)] p-4 flex items-center gap-3.5 shadow-[var(--shadow-card)]"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--fl-pastel-pink)] text-base font-extrabold text-[var(--fl-ink)] tabular-nums">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-extrabold text-[var(--fl-ink)] truncate">
                          {prod.name}
                        </div>
                        <div className="text-xs font-semibold text-[var(--fl-muted)] tabular-nums mt-0.5">
                          Đã bán {prod.quantitySold} phần · {formatVnd(prod.revenueVnd)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : data.customer.recentOrders.length === 0 ? (
              <div className="rounded-[18px] border border-dashed border-[var(--fl-border-strong)] bg-[var(--fl-surface)] p-7 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--fl-pastel-pink)] text-[var(--fl-ink)]">
                  <Cake className="h-6 w-6" />
                </div>
                <p className="text-[16px] font-bold text-[var(--fl-ink)]">
                  Bạn chưa có đơn hàng nào
                </p>
                <p className="text-sm text-[var(--fl-muted)]">
                  Mở thực đơn 14 món bánh và bấm Thêm vào giỏ để đặt đơn đầu tiên.
                </p>
                <Link
                  href="/menu"
                  className="inline-flex h-11 items-center rounded-full bg-[#10083F] px-6 text-sm font-bold text-white hover:bg-[#1D125E]"
                >
                  Xem thực đơn 14 món
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {data.customer.recentOrders.slice(0, 4).map((o) => (
                  <Link
                    key={o.id}
                    href={`/orders/${o.orderCode}`}
                    className="rounded-[16px] border border-[var(--fl-border)] bg-[var(--fl-surface)] p-4 hover:border-[var(--fl-pastel-pink-border)] hover:-translate-y-0.5 transition-all shadow-[var(--shadow-card)] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-extrabold text-[var(--fl-ink)] tabular-nums">
                        {o.orderCode}
                      </span>
                      <span className="rounded-full bg-[var(--fl-pastel-pink)] px-2.5 py-0.5 text-xs font-bold text-[var(--fl-ink)]">
                        {orderStatusVi(o.status)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[var(--fl-muted)]">{formatDateVi(o.createdAt)}</span>
                      <span className="font-extrabold text-[var(--fl-ink)] tabular-nums">
                        {formatVnd(o.totalVnd)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Fluenta Right 340px Column */}
        <FluentaRightRail
          data={data}
          mode={activeMode}
          quickActions={quickActions}
          onCopyCode={handleCopyCode}
        />
      </div>
    </div>
  );
}
