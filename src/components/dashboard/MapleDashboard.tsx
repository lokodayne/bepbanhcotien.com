"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Cake,
  Check,
  Clock,
  Copy,
  CreditCard,
  Image as ImageIcon,
  LayoutGrid,
  Package,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import { RadialGauge } from "./RadialGauge";
import { Skeleton } from "@/components/ui/primitives";
import { formatDateVi, formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

export interface DashboardSummaryPayload {
  user: {
    id: string;
    name: string;
    email: string;
    role: "FOUNDER" | "ADMIN" | "STAFF" | "CUSTOMER";
    emailVerified: boolean;
    totpEnabled: boolean;
  };
  customer: {
    totalSpentVnd: number;
    paidOrdersCount: number;
    pendingPayVnd: number;
    pendingPayCount: number;
    totalOrders: number;
    deliveredOrders: number;
    inProgressOrders: number;
    rewardPoints: number;
    refundPendingCount: number;
    vouchersTotalCount: number;
    usableVouchersCount: number;
    usedVouchersCount: number;
    vouchers: Array<{
      id: string;
      code: string;
      title: string;
      discountType: string;
      discountValue: number;
      maxDiscountVnd: number | null;
      minOrderVnd: number;
      expiresAt: string;
      isUsable: boolean;
      isUsed: boolean;
      isExpired: boolean;
      isWelcomeGift: boolean;
    }>;
    recentOrders: Array<{
      id: string;
      orderCode: string;
      status: string;
      paymentStatus: string;
      totalVnd: number;
      createdAt: string;
    }>;
  };
  admin: {
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    paidOrdersCount: number;
    paidRevenueVnd: number;
    completedRevenueVnd: number;
    refundingAmountVnd: number;
    awaitingVerifyCount: number;
    totalProductsCount: number;
    outOfStockCount: number;
    pendingImageReviewCount: number;
    activeVouchersCount: number;
    voucherRedemptionsCount: number;
    newCustomersCount: number;
    openIssuesCount: number;
    topProducts: Array<{ productId: string; name: string; quantitySold: number; revenueVnd: number }>;
    timeSeries: Array<{ date: string; orders: number; paidRevenueVnd: number }>;
  } | null;
}

type ViewMode = "customer" | "vouchers" | "admin";

function formatShortK(vnd: number): string {
  if (vnd >= 1_000_000) return `${(vnd / 1_000_000).toFixed(1)}tr`;
  if (vnd >= 1_000) return `${Math.round(vnd / 1_000)}k`;
  return String(vnd);
}

export function MapleDashboard({
  initialMode = "customer",
  embeddedInFounder = false,
}: {
  initialMode?: ViewMode;
  embeddedInFounder?: boolean;
}) {
  const { toast } = useApp();
  const [data, setData] = useState<DashboardSummaryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<ViewMode>(initialMode);
  const [activeQuick, setActiveQuick] = useState<number | null>(null);
  const [clockText, setClockText] = useState("");
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    hero: true,
    tileA: true,
    tileB: false,
    wide: true,
    tileC: false,
    tileD: false,
  });

  useEffect(() => {
    fetch("/api/dashboard/summary", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setData(d);
        if (initialMode === "admin" && d?.admin) {
          setMode("admin");
        }
      })
      .finally(() => setLoading(false));
  }, [initialMode]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const time = new Intl.DateTimeFormat("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
      }).format(now);
      const date = new Intl.DateTimeFormat("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
      }).format(now);
      setClockText(`${time} · ${date} · Asia/Ho_Chi_Minh`);
    };
    updateClock();
    const timer = setInterval(updateClock, 30_000);
    return () => clearInterval(timer);
  }, []);

  if (loading || !data) {
    return (
      <div className="neu-canvas min-h-[75vh] px-6 py-8">
        <div className="mx-auto max-w-[1380px]">
          <Skeleton className="h-[580px] w-full rounded-[20px]" />
        </div>
      </div>
    );
  }

  const canAdmin = Boolean(data.admin);
  const activeMode: ViewMode = mode === "admin" && !canAdmin ? "customer" : mode;
  const cust = data.customer;
  const adm = data.admin;

  const usableVouchers = cust.vouchers.filter((v) => v.isUsable);
  const customerPaidRatio =
    cust.totalOrders > 0 ? Math.round((cust.paidOrdersCount / cust.totalOrders) * 100) : 0;
  const customerVoucherRatio =
    cust.vouchersTotalCount > 0
      ? Math.round((cust.usableVouchersCount / cust.vouchersTotalCount) * 100)
      : 0;

  const adminDeliveredRatio =
    adm && adm.totalOrders > 0 ? Math.round((adm.deliveredOrders / adm.totalOrders) * 100) : 0;
  const adminPaidRatio =
    adm && adm.totalOrders > 0 ? Math.round((adm.paidOrdersCount / adm.totalOrders) * 100) : 0;
  const adminStockReadyRatio =
    adm && adm.totalProductsCount > 0
      ? Math.round(((adm.totalProductsCount - adm.outOfStockCount) / adm.totalProductsCount) * 100)
      : 100;

  const toggleCard = (key: string) =>
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast(`Đã sao chép mã voucher ${code}`, "success");
    } catch {
      toast(`Mã voucher: ${code}`, "info");
    }
  };

  return (
    <div
      className={`neu-canvas w-full ${
        embeddedInFounder ? "rounded-[24px] p-5 sm:p-7" : "min-h-screen px-5 py-7 lg:px-10 lg:py-9"
      }`}
    >
      <div className="mx-auto max-w-[1380px]">
        {/* Top Header Bar — Maple Ridge House */}
        <header className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6 mb-8">
          <div className="flex items-center gap-5">
            <div className="neu-raised w-16 h-16 rounded-[20px] flex items-center justify-center shrink-0">
              {activeMode === "admin" ? (
                <ShieldCheck className="h-7 w-7 text-[#E8A552]" />
              ) : (
                <Cake className="h-7 w-7 text-[#E8A552]" />
              )}
            </div>
            <div>
              <p className="text-sm tracking-wide text-[#756A60] dark:text-[#A99FB8]">
                Xin chào, {data.user.name}
              </p>
              <h1 className="font-serif-heading font-bold text-2xl sm:text-3xl text-[#4A4239] dark:text-[#FAF7F5] leading-tight">
                {activeMode === "admin"
                  ? "Quản trị Bếp Bánh Cô Tiên"
                  : activeMode === "vouchers"
                  ? "Kho Voucher & Ưu Đãi"
                  : "Bảng Điều Khiển Chi Tiêu"}
              </h1>
              <p className="font-mono text-xs text-[#756A60] dark:text-[#A99FB8] mt-0.5 tabular-nums">
                {clockText || "Asia/Ho_Chi_Minh"} · {data.user.role}
              </p>
            </div>
          </div>

          {/* 3 Tactile Mode Pills (raised <-> recessed) */}
          <div className="flex flex-wrap items-center gap-3" role="tablist" aria-label="Chế độ bảng điều khiển">
            <button
              type="button"
              role="tab"
              aria-selected={activeMode === "customer"}
              onClick={() => setMode("customer")}
              className={`font-semibold text-sm sm:text-[15px] px-5 sm:px-7 py-3.5 rounded-[20px] flex items-center gap-2.5 transition active:scale-[0.97] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#10083F] ${
                activeMode === "customer"
                  ? "neu-recessed text-[#D48A3B]"
                  : "neu-raised text-[#756A60] dark:text-[#B8AEC7] hover:text-[#4A4239]"
              }`}
            >
              <Wallet className="h-4 w-4" /> Chi tiêu của tôi
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeMode === "vouchers"}
              onClick={() => setMode("vouchers")}
              className={`font-semibold text-sm sm:text-[15px] px-5 sm:px-7 py-3.5 rounded-[20px] flex items-center gap-2.5 transition active:scale-[0.97] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#10083F] ${
                activeMode === "vouchers"
                  ? "neu-recessed text-[#D48A3B]"
                  : "neu-raised text-[#756A60] dark:text-[#B8AEC7] hover:text-[#4A4239]"
              }`}
            >
              <Ticket className="h-4 w-4" /> Voucher ({cust.usableVouchersCount})
            </button>

            {canAdmin ? (
              <button
                type="button"
                role="tab"
                aria-selected={activeMode === "admin"}
                onClick={() => setMode("admin")}
                className={`font-semibold text-sm sm:text-[15px] px-5 sm:px-7 py-3.5 rounded-[20px] flex items-center gap-2.5 transition active:scale-[0.97] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#10083F] ${
                  activeMode === "admin"
                    ? "neu-recessed text-[#D48A3B]"
                    : "neu-raised text-[#756A60] dark:text-[#B8AEC7] hover:text-[#4A4239]"
                }`}
              >
                <ShieldCheck className="h-4 w-4" /> Quản trị (Admin)
              </button>
            ) : null}

            <Link
              href="/dashboards"
              className="neu-raised font-semibold text-sm sm:text-[15px] px-5 py-3.5 rounded-[20px] flex items-center gap-2 text-[#5A5048] dark:text-[#D4CBD8] hover:text-[#10083F] transition active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#10083F]"
            >
              <LayoutGrid className="h-4 w-4" /> Danh sách bảng
            </Link>
          </div>
        </header>

        {/* Main 2-Column Layout: Left Bento Grid + Right 360px Rail */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-7">
          {/* LEFT SECTION */}
          <section>
            <div className="flex items-center justify-between mb-5 px-1">
              <h2 className="font-semibold text-lg text-[#4A4239] dark:text-[#FAF7F5]">
                {activeMode === "admin"
                  ? "Tổng quan vận hành cửa hàng"
                  : activeMode === "vouchers"
                  ? "Danh sách voucher chi tiết"
                  : "Tổng quan tài khoản"}
              </h2>
              <span className="text-sm text-[#756A60] dark:text-[#A99FB8] tabular-nums">
                {activeMode === "admin" && adm
                  ? `${adm.totalOrders} đơn · ${adm.totalProductsCount} sản phẩm`
                  : `${cust.totalOrders} đơn · ${cust.usableVouchersCount} voucher khả dụng`}
              </span>
            </div>

            {activeMode === "vouchers" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {cust.vouchers.length === 0 ? (
                  <div className="neu-raised rounded-[20px] p-10 md:col-span-2 text-center space-y-2">
                    <Ticket className="h-9 w-9 mx-auto text-[#756A60]" />
                    <h3 className="font-bold text-lg text-[#4A4239] dark:text-[#FAF7F5]">
                      Bạn chưa có voucher nào
                    </h3>
                    <p className="text-sm text-[#756A60]">
                      Tạo tài khoản để nhận ngay 2 mã giảm 15% (tối đa 45.000đ) và 3 mã miễn phí giao hàng.
                    </p>
                  </div>
                ) : (
                  cust.vouchers.map((v) => (
                    <article
                      key={v.id}
                      className={`${
                        v.isUsable ? "neu-raised" : "neu-dim opacity-75"
                      } rounded-[20px] p-6 flex flex-col justify-between gap-4`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-mono text-base font-bold text-[#10083F] dark:text-[#F8C9D0]">
                            {v.code}
                          </div>
                          <h3 className="font-semibold text-sm text-[#4A4239] dark:text-[#FAF7F5] mt-1">
                            {v.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyCode(v.code)}
                          aria-label={`Sao chép ${v.code}`}
                          className={`w-11 h-11 rounded-[16px] flex items-center justify-center shrink-0 transition active:scale-95 cursor-pointer ${
                            v.isUsable ? "neu-glow-amber text-[#B97222]" : "neu-raised-sm text-[#8A7F73]"
                          }`}
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-xs text-[#756A60] dark:text-[#A99FB8] pt-2">
                        <span>HSD: {formatDateVi(v.expiresAt)}</span>
                        <span className="neu-recessed-sm px-3 py-1 rounded-full font-semibold">
                          {v.isUsable ? "Có thể dùng" : v.isUsed ? "Đã sử dụng" : "Hết hạn"}
                        </span>
                      </div>
                    </article>
                  ))
                )}
              </div>
            ) : activeMode === "admin" && adm ? (
              /* ADMIN BENTO GRID (Maple Ridge House exact structure) */
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 auto-rows-[minmax(176px,auto)]">
                {/* 2x2 Hero Revenue Card */}
                <article
                  className={`${
                    toggles.hero ? "neu-raised" : "neu-dim"
                  } rounded-[20px] p-6 col-span-2 row-span-2 flex flex-col justify-between transition`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-xl text-[#4A4239] dark:text-[#FAF7F5]">
                        Doanh thu đã thanh toán
                      </h3>
                      <p className="text-sm text-[#756A60] dark:text-[#A99FB8] mt-0.5">
                        {adm.paidOrdersCount} đơn VietQR đã đối soát
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCard("hero")}
                      aria-label="Chuyển đổi hiển thị thẻ doanh thu"
                      className={`w-16 h-16 rounded-[20px] flex items-center justify-center transition active:scale-95 cursor-pointer ${
                        toggles.hero ? "neu-glow-amber text-[#D48A3B]" : "neu-raised-sm text-[#A69B8E]"
                      }`}
                    >
                      <Wallet className="h-7 w-7" />
                    </button>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                    <div>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8] mb-1">Thực thu VietQR</p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                        {formatVnd(adm.paidRevenueVnd)}
                      </p>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8] mt-1 tabular-nums">
                        Hoàn tất: {formatVnd(adm.completedRevenueVnd)}
                      </p>
                    </div>

                    <div className="w-full sm:w-1/2 space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#756A60] dark:text-[#A99FB8] mb-1.5">
                          <span className="truncate">Tỷ lệ đã thanh toán</span>
                          <span className="font-mono font-semibold text-[#D48A3B] shrink-0">{adminPaidRatio}%</span>
                        </div>
                        <div className="neu-recessed-sm h-4 rounded-full p-1">
                          <div
                            className="h-full rounded-full bg-[#E8A552] transition-all"
                            style={{ width: `${Math.max(4, adminPaidRatio)}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#756A60] dark:text-[#A99FB8] mb-1.5">
                          <span className="truncate">Tỷ lệ giao hoàn tất</span>
                          <span className="font-mono font-semibold text-[#7FB069] shrink-0">{adminDeliveredRatio}%</span>
                        </div>
                        <div className="neu-recessed-sm h-4 rounded-full p-1">
                          <div
                            className="h-full rounded-full bg-[#A2AD55] transition-all"
                            style={{ width: `${Math.max(4, adminDeliveredRatio)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </article>

                {/* 1x1 Pending Confirmation */}
                <article className="neu-raised rounded-[20px] p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-base text-[#4A4239] dark:text-[#FAF7F5]">Chờ xác nhận</h3>
                    <Link
                      href="/founder/orders"
                      className="w-11 h-11 rounded-[16px] neu-glow-olive flex items-center justify-center text-[#5A6D25] active:scale-95 transition"
                      aria-label="Mở đơn chờ xác nhận"
                    >
                      <Clock className="h-5 w-5" />
                    </Link>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                      {adm.pendingOrders}
                    </p>
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                      {adm.awaitingVerifyCount} chờ đối soát QR
                    </p>
                  </div>
                </article>

                {/* 1x1 Delivered */}
                <article className="neu-dim rounded-[20px] p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-base text-[#756A60] dark:text-[#C5BCD2]">Đã giao</h3>
                    <div className="w-11 h-11 rounded-[16px] neu-raised-sm flex items-center justify-center text-[#7FB069]">
                      <Check className="h-5 w-5" />
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                      {adm.deliveredOrders}
                    </p>
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">Tổng {adm.totalOrders} đơn</p>
                  </div>
                </article>

                {/* 2x1 Vouchers Overview */}
                <article className="neu-raised rounded-[20px] p-5 col-span-2 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-base text-[#4A4239] dark:text-[#FAF7F5]">
                        Voucher &amp; Khuyến mãi
                      </h3>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8] mt-0.5">
                        {adm.activeVouchersCount} mã đang hiệu lực · {adm.voucherRedemptionsCount} lượt đã dùng
                      </p>
                    </div>
                    <Link
                      href="/founder/vouchers"
                      className="w-11 h-11 rounded-[16px] neu-glow-amber flex items-center justify-center text-[#D48A3B] active:scale-95 transition"
                      aria-label="Quản lý voucher"
                    >
                      <Ticket className="h-5 w-5" />
                    </Link>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <p className="font-mono text-2xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                      {adm.activeVouchersCount} <span className="text-xs font-normal">mã</span>
                    </p>
                    <div className="w-1/2">
                      <div className="flex justify-between text-[11px] text-[#756A60] mb-1">
                        <span>Đã quy đổi</span>
                        <span className="font-mono text-[#D48A3B]">{adm.voucherRedemptionsCount} lượt</span>
                      </div>
                      <div className="neu-recessed-sm h-3 rounded-full p-0.5">
                        <div
                          className="h-full rounded-full bg-[#E8A552]"
                          style={{
                            width: `${Math.min(100, Math.max(8, adm.voucherRedemptionsCount * 10))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </article>

                {/* 1x1 New Customers */}
                <article className="neu-dim rounded-[20px] p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-base text-[#756A60] dark:text-[#C5BCD2]">Khách mới</h3>
                    <Link
                      href="/founder/customers"
                      className="w-11 h-11 rounded-[16px] neu-raised-sm flex items-center justify-center text-[#5B7DB1]"
                    >
                      <Users className="h-5 w-5" />
                    </Link>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                      {adm.newCustomersCount}
                    </p>
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">Trong 30 ngày qua</p>
                  </div>
                </article>

                {/* 1x1 Refund / Stock */}
                <article className="neu-dim rounded-[20px] p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-base text-[#756A60] dark:text-[#C5BCD2]">Hoàn tiền</h3>
                    <div className="w-11 h-11 rounded-[16px] neu-raised-sm flex items-center justify-center text-[#C86D82]">
                      <CreditCard className="h-5 w-5" />
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                      {formatVnd(adm.refundingAmountVnd)}
                    </p>
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                      Hết hàng: {adm.outOfStockCount} món
                    </p>
                  </div>
                </article>

                {/* 2x1 Quick Admin Actions */}
                <article className="neu-raised rounded-[20px] p-5 col-span-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-base text-[#4A4239] dark:text-[#FAF7F5]">Thao tác nhanh</h3>
                    <span className="text-xs text-[#756A60] dark:text-[#A99FB8]">chạm để mở</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { href: "/founder/orders", label: "Đơn hàng", icon: Package, color: "text-[#E8A552]" },
                      { href: "/founder/products", label: "Menu & Ảnh", icon: Cake, color: "text-[#5B7DB1]" },
                      { href: "/founder/vouchers", label: "Voucher", icon: Ticket, color: "text-[#7FB069]" },
                    ].map((act, idx) => (
                      <Link
                        key={act.href}
                        href={act.href}
                        onClick={() => setActiveQuick(idx)}
                        className={`${
                          activeQuick === idx ? "neu-recessed-sm" : "neu-raised-sm"
                        } rounded-[16px] py-3 flex flex-col items-center gap-1.5 transition active:scale-95`}
                      >
                        <act.icon className={`h-5 w-5 ${act.color}`} />
                        <span className="text-xs font-semibold text-[#5A5048] dark:text-[#E5DFEC]">
                          {act.label}
                        </span>
                      </Link>
                    ))}
                  </div>
                </article>
              </div>
            ) : (
              /* CUSTOMER BENTO GRID (Maple Ridge House exact structure) */
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 auto-rows-[minmax(176px,auto)]">
                {/* 2x2 Hero Spending Card: Đã chi bao nhiêu */}
                <article
                  className={`${
                    toggles.hero ? "neu-raised" : "neu-dim"
                  } rounded-[20px] p-6 col-span-2 row-span-2 flex flex-col justify-between transition`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-xl text-[#4A4239] dark:text-[#FAF7F5]">
                        Tổng đã chi tiêu
                      </h3>
                      <p className="text-sm text-[#756A60] dark:text-[#A99FB8] mt-0.5">
                        {cust.paidOrdersCount} đơn đã thanh toán · {cust.pendingPayCount} đơn chờ chuyển khoản
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCard("hero")}
                      aria-label="Chuyển đổi hiển thị thẻ chi tiêu"
                      className={`w-16 h-16 rounded-[20px] flex items-center justify-center transition active:scale-95 cursor-pointer ${
                        toggles.hero ? "neu-glow-amber text-[#D48A3B]" : "neu-raised-sm text-[#A69B8E]"
                      }`}
                    >
                      <Wallet className="h-7 w-7" />
                    </button>
                  </div>

                  <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                    <div>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8] mb-1">Đã thanh toán thực tế</p>
                      <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                        {formatVnd(cust.totalSpentVnd)}
                      </p>
                      {cust.pendingPayVnd > 0 ? (
                        <p className="text-xs text-[#756A60] mt-1 tabular-nums">
                          Đang chờ VietQR: {formatVnd(cust.pendingPayVnd)}
                        </p>
                      ) : null}
                    </div>

                    <div className="w-full sm:w-1/2 space-y-3">
                      <div>
                        <div className="flex justify-between text-xs text-[#756A60] dark:text-[#A99FB8] mb-1.5">
                          <span>Đơn đã thanh toán</span>
                          <span className="font-mono font-semibold text-[#D48A3B]">{customerPaidRatio}%</span>
                        </div>
                        <div className="neu-recessed-sm h-4 rounded-full p-1">
                          <div
                            className="h-full rounded-full bg-[#E8A552] transition-all"
                            style={{ width: `${Math.max(4, customerPaidRatio)}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs text-[#756A60] dark:text-[#A99FB8] mb-1.5">
                          <span>Voucher sẵn dùng</span>
                          <span className="font-mono font-semibold text-[#7FB069]">{customerVoucherRatio}%</span>
                        </div>
                        <div className="neu-recessed-sm h-4 rounded-full p-1">
                          <div
                            className="h-full rounded-full bg-[#A2AD55] transition-all"
                            style={{ width: `${Math.max(4, customerVoucherRatio)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </article>

                {/* 1x1 Orders Card */}
                <article className="neu-raised rounded-[20px] p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-base text-[#4A4239] dark:text-[#FAF7F5]">Đơn hàng</h3>
                    <Link
                      href="/orders"
                      className="w-11 h-11 rounded-[16px] neu-glow-olive flex items-center justify-center text-[#5A6D25] active:scale-95 transition"
                      aria-label="Xem đơn hàng"
                    >
                      <Package className="h-5 w-5" />
                    </Link>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                      {cust.totalOrders}
                    </p>
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                      {cust.deliveredOrders} đã giao
                    </p>
                  </div>
                </article>

                {/* 1x1 Reward Points Card */}
                <article className="neu-dim rounded-[20px] p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-base text-[#756A60] dark:text-[#C5BCD2]">Điểm thưởng</h3>
                    <Link
                      href="/rewards"
                      className="w-11 h-11 rounded-[16px] neu-raised-sm flex items-center justify-center text-[#D48A3B]"
                      aria-label="Xem điểm thưởng"
                    >
                      <Award className="h-5 w-5" />
                    </Link>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                      {cust.rewardPoints}
                    </p>
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">điểm tích lũy</p>
                  </div>
                </article>

                {/* 2x1 Vouchers Card: Có voucher gì */}
                <article className="neu-raised rounded-[20px] p-5 col-span-2 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-base text-[#4A4239] dark:text-[#FAF7F5]">
                        Voucher bạn đang có
                      </h3>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8] mt-0.5">
                        {cust.usableVouchersCount} khả dụng · {cust.usedVouchersCount} đã sử dụng
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMode("vouchers")}
                      className="w-11 h-11 rounded-[16px] neu-glow-amber flex items-center justify-center text-[#D48A3B] active:scale-95 transition cursor-pointer"
                      aria-label="Xem tất cả voucher"
                    >
                      <Ticket className="h-5 w-5" />
                    </button>
                  </div>

                  {usableVouchers.length === 0 ? (
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                      Chưa có voucher khả dụng.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {usableVouchers.slice(0, 3).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => copyCode(v.code)}
                          className="neu-recessed-sm rounded-full px-3 py-1.5 text-xs font-mono font-bold text-[#10083F] dark:text-[#F8C9D0] inline-flex items-center gap-1.5 cursor-pointer hover:opacity-85"
                        >
                          {v.code} <Copy className="h-3 w-3" />
                        </button>
                      ))}
                      {usableVouchers.length > 3 ? (
                        <button
                          type="button"
                          onClick={() => setMode("vouchers")}
                          className="text-xs font-semibold underline text-[#756A60] cursor-pointer"
                        >
                          +{usableVouchers.length - 3} mã khác
                        </button>
                      ) : null}
                    </div>
                  )}
                </article>

                {/* 1x1 In-progress Orders */}
                <article className="neu-dim rounded-[20px] p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-base text-[#756A60] dark:text-[#C5BCD2]">Đang xử lý</h3>
                    <div className="w-11 h-11 rounded-[16px] neu-raised-sm flex items-center justify-center text-[#5B7DB1]">
                      <Clock className="h-5 w-5" />
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-2xl font-semibold text-[#4A4239] dark:text-[#FAF7F5] tabular-nums">
                      {cust.inProgressOrders}
                    </p>
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">đơn đang tiến hành</p>
                  </div>
                </article>

                {/* 1x1 Payment Channel */}
                <article className="neu-dim rounded-[20px] p-5 flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-base text-[#756A60] dark:text-[#C5BCD2]">VietQR</h3>
                    <div className="w-11 h-11 rounded-[16px] neu-raised-sm flex items-center justify-center text-[#7FB069]">
                      <QrCode className="h-5 w-5" />
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-base font-semibold text-[#4A4239] dark:text-[#FAF7F5]">
                      Chỉ VietQR
                    </p>
                    <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                      Hoàn chờ: {cust.refundPendingCount}
                    </p>
                  </div>
                </article>

                {/* 2x1 Quick Scenes / Actions */}
                <article className="neu-raised rounded-[20px] p-5 col-span-2 flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-base text-[#4A4239] dark:text-[#FAF7F5]">Thao tác nhanh</h3>
                    <span className="text-xs text-[#756A60] dark:text-[#A99FB8]">chạm để mở</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { href: "/menu", label: "Đặt bánh", icon: ShoppingBag, color: "text-[#E8A552]" },
                      { href: "/vouchers", label: "Kho Voucher", icon: Ticket, color: "text-[#5B7DB1]" },
                      { href: "/orders", label: "Đơn hàng", icon: Package, color: "text-[#7FB069]" },
                    ].map((act, idx) => (
                      <Link
                        key={act.href}
                        href={act.href}
                        onClick={() => setActiveQuick(idx)}
                        className={`${
                          activeQuick === idx ? "neu-recessed-sm" : "neu-raised-sm"
                        } rounded-[16px] py-3 flex flex-col items-center gap-1.5 transition active:scale-95`}
                      >
                        <act.icon className={`h-5 w-5 ${act.color}`} />
                        <span className="text-xs font-semibold text-[#5A5048] dark:text-[#E5DFEC]">
                          {act.label}
                        </span>
                      </Link>
                    ))}
                  </div>
                </article>
              </div>
            )}
          </section>

          {/* RIGHT 360px RAIL (Maple Ridge House Energy Dials + Security Panel) */}
          <aside className="flex flex-col gap-7">
            <div className="neu-raised rounded-[20px] p-6">
              <h2 className="font-semibold text-lg text-[#4A4239] dark:text-[#FAF7F5] mb-5">
                {activeMode === "admin" ? "Chỉ số kinh doanh" : "Chỉ số của tôi"}
              </h2>
              <div className="grid grid-cols-2 gap-5">
                {activeMode === "admin" && adm ? (
                  <>
                    <RadialGauge
                      percent={adm.paidRevenueVnd > 0 ? Math.min(100, Math.round((adm.paidRevenueVnd / 5_000_000) * 100)) : 0}
                      readout={formatShortK(adm.paidRevenueVnd)}
                      unit="VNĐ"
                      label="Doanh thu"
                      color="#E8A552"
                    />
                    <RadialGauge
                      percent={adminPaidRatio}
                      readout={String(adminPaidRatio)}
                      unit="%"
                      label="Đã thanh toán"
                      color="#5B7DB1"
                    />
                    <RadialGauge
                      percent={adminDeliveredRatio}
                      readout={String(adminDeliveredRatio)}
                      unit="%"
                      label="Đã giao"
                      color="#A2AD55"
                    />
                    <RadialGauge
                      percent={adminStockReadyRatio}
                      readout={String(adminStockReadyRatio)}
                      unit="%"
                      label="Sẵn kho"
                      color="#7FB069"
                    />
                  </>
                ) : (
                  <>
                    <RadialGauge
                      percent={cust.totalSpentVnd > 0 ? Math.min(100, Math.round((cust.totalSpentVnd / 1_000_000) * 100)) : 0}
                      readout={formatShortK(cust.totalSpentVnd)}
                      unit="VNĐ"
                      label="Đã chi"
                      color="#E8A552"
                    />
                    <RadialGauge
                      percent={Math.min(100, cust.totalOrders * 15)}
                      readout={String(cust.totalOrders)}
                      unit="đơn"
                      label="Tổng đơn"
                      color="#5B7DB1"
                    />
                    <RadialGauge
                      percent={customerVoucherRatio}
                      readout={String(cust.usableVouchersCount)}
                      unit="mã"
                      label="Voucher còn"
                      color="#A2AD55"
                    />
                    <RadialGauge
                      percent={Math.min(100, cust.rewardPoints)}
                      readout={String(cust.rewardPoints)}
                      unit="điểm"
                      label="Điểm thưởng"
                      color="#7FB069"
                    />
                  </>
                )}
              </div>
            </div>

            <div className="neu-raised rounded-[20px] p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-semibold text-lg text-[#4A4239] dark:text-[#FAF7F5]">
                  {activeMode === "admin" ? "Hệ thống & Đối soát" : "Voucher & Trạng thái"}
                </h2>
                <span className="text-[11px] px-3 py-1 rounded-full neu-recessed-sm text-[#5A6D25] dark:text-[#C4D182] font-bold">
                  {activeMode === "admin" ? "ACTIVE" : "VIETQR"}
                </span>
              </div>

              {activeMode === "admin" && adm ? (
                <div className="flex flex-col gap-4">
                  <Link href="/founder/orders" className="flex items-center gap-4 group">
                    <div className="neu-recessed-sm w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0">
                      <QrCode className="h-5 w-5 text-[#7FB069]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[#4A4239] dark:text-[#FAF7F5] group-hover:underline">
                        Đối soát VietQR
                      </p>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                        {adm.awaitingVerifyCount} đơn chờ kiểm tra giao dịch
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#7FB069]">{adm.awaitingVerifyCount}</span>
                  </Link>

                  <Link href="/founder/products" className="flex items-center gap-4 group">
                    <div className="neu-recessed-sm w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0">
                      <ImageIcon className="h-5 w-5 text-[#5B7DB1]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[#4A4239] dark:text-[#FAF7F5] group-hover:underline">
                        Ảnh menu chờ duyệt
                      </p>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                        {adm.pendingImageReviewCount}/{adm.totalProductsCount} món cần duyệt ảnh
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#5B7DB1]">
                      {adm.pendingImageReviewCount}/{adm.totalProductsCount}
                    </span>
                  </Link>

                  <Link href="/founder/issues" className="flex items-center gap-4 group">
                    <div className="neu-recessed-sm w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-5 w-5 text-[#7FB069]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-[#4A4239] dark:text-[#FAF7F5] group-hover:underline">
                        Báo cáo sự cố mở
                      </p>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                        {adm.openIssuesCount === 0 ? "Không có sự cố tồn đọng" : `${adm.openIssuesCount} yêu cầu cần xử lý`}
                      </p>
                    </div>
                    <Check className="h-4 w-4 text-[#7FB069]" />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {usableVouchers.slice(0, 2).map((v) => (
                    <div key={v.id} className="flex items-center gap-4">
                      <div className="neu-recessed-sm w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0">
                        <Ticket className="h-5 w-5 text-[#E8A552]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-mono font-bold text-xs text-[#4A4239] dark:text-[#FAF7F5] truncate">
                          {v.code}
                        </p>
                        <p className="text-xs text-[#756A60] dark:text-[#A99FB8] truncate">{v.title}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyCode(v.code)}
                        aria-label={`Sao chép ${v.code}`}
                        className="text-xs font-bold text-[#5B7DB1] hover:underline cursor-pointer"
                      >
                        Copy
                      </button>
                    </div>
                  ))}
                  {usableVouchers.length === 0 ? (
                    <div className="flex items-center gap-4">
                      <div className="neu-recessed-sm w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0">
                        <Ticket className="h-5 w-5 text-[#756A60]" />
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-sm text-[#4A4239] dark:text-[#FAF7F5]">Kho voucher</p>
                        <p className="text-xs text-[#756A60]">Chưa có mã khả dụng</p>
                      </div>
                    </div>
                  ) : null}

                  <div className="flex items-center gap-4">
                    <div className="neu-recessed-sm w-12 h-12 rounded-[16px] flex items-center justify-center shrink-0">
                      <ShieldCheck className="h-5 w-5 text-[#7FB069]" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm text-[#4A4239] dark:text-[#FAF7F5]">Tài khoản bảo mật</p>
                      <p className="text-xs text-[#756A60] dark:text-[#A99FB8]">
                        Tài khoản đang hoạt động
                      </p>
                    </div>
                    <Check className="h-4 w-4 text-[#7FB069]" />
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Admin Bottom Analytics Row (Top Products & Daily Revenue) */}
        {activeMode === "admin" && adm ? (
          <div className="mt-7 grid grid-cols-1 lg:grid-cols-2 gap-7">
            <div className="neu-raised rounded-[20px] p-6 space-y-4">
              <h2 className="font-semibold text-lg text-[#4A4239] dark:text-[#FAF7F5]">Sản phẩm bán chạy</h2>
              {adm.topProducts.length === 0 ? (
                <p className="text-sm text-[#756A60]">Chưa có dữ liệu đơn hàng thực tế.</p>
              ) : (
                <div className="space-y-2.5">
                  {adm.topProducts.map((tp) => (
                    <div key={tp.productId} className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-[#4A4239] dark:text-[#FAF7F5]">{tp.name}</span>
                      <span className="font-mono text-xs text-[#756A60] dark:text-[#A99FB8] tabular-nums">
                        {tp.quantitySold} phần · <strong>{formatVnd(tp.revenueVnd)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="neu-raised rounded-[20px] p-6 space-y-4">
              <h2 className="font-semibold text-lg text-[#4A4239] dark:text-[#FAF7F5]">
                Doanh thu VietQR theo ngày (30 ngày)
              </h2>
              {adm.timeSeries.length === 0 ? (
                <p className="text-sm text-[#756A60]">Chưa có giao dịch trong 30 ngày qua.</p>
              ) : (
                <div className="space-y-2.5">
                  {adm.timeSeries.slice(-8).map((row) => {
                    const maxV = Math.max(1, ...adm.timeSeries.map((r) => r.paidRevenueVnd));
                    const pct = Math.max(6, Math.round((row.paidRevenueVnd / maxV) * 100));
                    return (
                      <div key={row.date} className="flex items-center gap-3 text-xs">
                        <span className="w-24 font-mono text-[#756A60]">{row.date}</span>
                        <div className="flex-1 neu-recessed-sm h-3 rounded-full p-0.5">
                          <div className="h-full rounded-full bg-[#E8A552]" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="w-24 text-right font-mono font-bold tabular-nums">
                          {formatVnd(row.paidRevenueVnd)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
