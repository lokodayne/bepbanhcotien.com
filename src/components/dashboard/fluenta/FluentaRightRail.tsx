"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  AlertCircle,
  Award,
  Cake,
  Check,
  ChevronRight,
  Clock,
  Copy,
  LayoutGrid,
  Package,
  QrCode,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Ticket,
} from "lucide-react";
import { formatDateVi, formatVnd } from "@/lib/utils";
import { orderStatusVi } from "./buildFluentaData";
import type { DashboardSummaryData, FluentaMode, FluentaQuickAction } from "./types";

const TONE_BG: Record<FluentaQuickAction["tone"], string> = {
  pink: "bg-[var(--fl-pastel-pink)] text-[#10083F] dark:text-[#F8C9D0]",
  peach: "bg-[var(--fl-pastel-peach)] text-[#9A4B1A] dark:text-[#FCD34D]",
  sage: "bg-[var(--fl-pastel-sage)] text-[#3B4412] dark:text-[#D9E496]",
  lavender: "bg-[var(--fl-pastel-lavender)] text-[#4C1D95] dark:text-[#DDD6FE]",
};

function ActionIcon({ icon }: { icon: FluentaQuickAction["icon"] }) {
  const cls = "h-[18px] w-[18px]";
  switch (icon) {
    case "cake":
      return <Cake className={cls} />;
    case "cart":
      return <ShoppingBag className={cls} />;
    case "grid":
      return <LayoutGrid className={cls} />;
    case "settings":
      return <Settings className={cls} />;
    case "orders":
      return <Package className={cls} />;
    case "ticket":
      return <Ticket className={cls} />;
    default:
      return <ShieldCheck className={cls} />;
  }
}

interface FluentaRightRailProps {
  data: DashboardSummaryData;
  mode: FluentaMode;
  quickActions: FluentaQuickAction[];
  onCopyCode: (code: string) => void;
}

export function FluentaRightRail({
  data,
  mode,
  quickActions,
  onCopyCode,
}: FluentaRightRailProps) {
  const [tab, setTab] = useState<"primary" | "secondary">("primary");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const cust = data.customer;
  const adm = data.admin;

  const usableVouchers = cust.vouchers.filter((v) => v.isUsable);
  const dailySeries = adm?.timeSeries.slice(-7) || [];
  const maxDailyRev = Math.max(1, ...dailySeries.map((d) => d.paidRevenueVnd));

  const handleCopy = (code: string) => {
    onCopyCode(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1600);
  };

  return (
    <aside className="flex flex-col gap-5">
      {/* Fluenta Top Quick-Stat Bar */}
      <div className="flex flex-wrap items-center justify-end gap-4 px-1 text-[14.5px] font-extrabold text-[var(--fl-ink)] tabular-nums">
        {mode === "admin" && adm ? (
          <>
            <span className="inline-flex items-center gap-1.5" title="Đơn chờ xác nhận">
              <Clock className="h-4 w-4 text-[#D97A4E]" />
              {adm.pendingOrders}
            </span>
            <span className="inline-flex items-center gap-1.5" title="Chờ kiểm tra VietQR">
              <QrCode className="h-4 w-4 text-[#9C3B55]" />
              {adm.awaitingVerifyCount}
            </span>
            <span className="inline-flex items-center gap-1.5" title="Mã giảm giá đang mở">
              <Ticket className="h-4 w-4 text-[#5C6621]" />
              {adm.activeVouchersCount}
            </span>
            <span className="inline-flex items-center gap-1.5" title="Sự cố đang mở">
              <AlertCircle className="h-4 w-4 text-[#B91C1C]" />
              {adm.openIssuesCount}
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5" title="Tổng số đơn hàng">
              <Package className="h-4 w-4 text-[#9C3B55]" />
              {cust.totalOrders}
            </span>
            <span className="inline-flex items-center gap-1.5" title="Mã giảm giá còn dùng">
              <Ticket className="h-4 w-4 text-[#D97A4E]" />
              {cust.usableVouchersCount}
            </span>
            <span className="inline-flex items-center gap-1.5" title="Điểm tích lũy">
              <Award className="h-4 w-4 text-[#5C6621]" />
              {cust.rewardPoints}
            </span>
          </>
        )}
      </div>

      {/* Fluenta 2-Tab Card */}
      <section className="rounded-[20px] border border-[var(--fl-border)] bg-[var(--fl-surface)] overflow-hidden shadow-[var(--shadow-card)]">
        <div role="tablist" className="grid grid-cols-2 border-b border-[var(--fl-border)]">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "primary"}
            onClick={() => setTab("primary")}
            className={`relative min-h-[48px] px-3 py-3 text-[13px] font-extrabold uppercase tracking-[0.06em] cursor-pointer transition-colors ${
              tab === "primary"
                ? "text-[var(--fl-ink)]"
                : "text-[var(--fl-muted)] hover:text-[var(--fl-ink)]"
            }`}
          >
            {mode === "admin" ? "Cần xử lý" : "Mã giảm giá"}
            {tab === "primary" ? (
              reduced ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-[#10083F] dark:bg-[#F8C9D0]"
                />
              ) : (
                <motion.span
                  layoutId="fluenta-rail-tab-underline"
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-[#10083F] dark:bg-[#F8C9D0]"
                />
              )
            ) : null}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "secondary"}
            onClick={() => setTab("secondary")}
            className={`relative min-h-[48px] px-3 py-3 text-[13px] font-extrabold uppercase tracking-[0.06em] cursor-pointer transition-colors ${
              tab === "secondary"
                ? "text-[var(--fl-ink)]"
                : "text-[var(--fl-muted)] hover:text-[var(--fl-ink)]"
            }`}
          >
            {mode === "admin" ? "Doanh thu ngày" : "Đơn gần đây"}
            {tab === "secondary" ? (
              reduced ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-[#10083F] dark:bg-[#F8C9D0]"
                />
              ) : (
                <motion.span
                  layoutId="fluenta-rail-tab-underline"
                  transition={{ type: "spring", stiffness: 460, damping: 36 }}
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-[#10083F] dark:bg-[#F8C9D0]"
                />
              )
            ) : null}
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-4 space-y-3">
          {mode === "admin" && adm ? (
            tab === "primary" ? (
              <div className="space-y-2.5">
                {[
                  {
                    label: "Đơn chờ xác nhận",
                    count: `${adm.pendingOrders} đơn`,
                    href: "/founder/orders",
                    highlight: adm.pendingOrders > 0,
                  },
                  {
                    label: "Giao dịch chờ kiểm tra QR",
                    count: `${adm.awaitingVerifyCount} đơn`,
                    href: "/founder/orders",
                    highlight: adm.awaitingVerifyCount > 0,
                  },
                  {
                    label: "Báo cáo sự cố đang mở",
                    count: `${adm.openIssuesCount} mục`,
                    href: "/founder/issues",
                    highlight: adm.openIssuesCount > 0,
                  },
                  {
                    label: "Tiền đang chờ hoàn lại",
                    count: formatVnd(adm.refundingAmountVnd),
                    href: "/founder/orders",
                    highlight: adm.refundingAmountVnd > 0,
                  },
                ].map((row) => (
                  <Link
                    key={row.label}
                    href={row.href}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-sm transition-colors ${
                      row.highlight
                        ? "border-[#EABAC2] bg-[#FDF2F4] dark:bg-[#2B2038]"
                        : "border-[var(--fl-border)] hover:bg-[var(--surface-muted)]"
                    }`}
                  >
                    <span className="font-semibold text-[var(--fl-ink)]">{row.label}</span>
                    <span className="font-extrabold text-[var(--fl-ink)] tabular-nums shrink-0">
                      {row.count}
                    </span>
                  </Link>
                ))}
              </div>
            ) : dailySeries.length === 0 ? (
              <div className="py-8 px-3 text-center space-y-2">
                <p className="text-[15px] font-bold text-[var(--fl-ink)]">
                  Chưa có giao dịch trong 30 ngày qua
                </p>
                <p className="text-sm text-[var(--fl-muted)]">
                  Biểu đồ doanh thu theo ngày sẽ tự cập nhật khi có đơn thanh toán VietQR.
                </p>
              </div>
            ) : (
              <div className="space-y-3 py-1">
                {dailySeries.map((day) => {
                  const pct = Math.max(8, Math.round((day.paidRevenueVnd / maxDailyRev) * 100));
                  return (
                    <div key={day.date} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between font-bold text-[var(--fl-ink)]">
                        <span>{day.date.slice(5)}</span>
                        <span className="tabular-nums">
                          {formatVnd(day.paidRevenueVnd)} ({day.orders} đơn)
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#10083F] dark:bg-[#F8C9D0]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : tab === "primary" ? (
            usableVouchers.length === 0 ? (
              <div className="py-7 px-3 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--fl-pastel-pink)] text-[var(--fl-ink)]">
                  <Ticket className="h-6 w-6" />
                </div>
                <p className="text-[15px] font-bold text-[var(--fl-ink)]">
                  Hiện chưa có mã giảm giá khả dụng
                </p>
                <p className="text-sm text-[var(--fl-muted)] leading-relaxed">
                  Mã giảm giá mới từ chương trình của Bếp sẽ hiển thị tại đây khi có.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {usableVouchers.slice(0, 4).map((v) => (
                  <div
                    key={v.id}
                    className="rounded-2xl border border-[var(--fl-border)] bg-[var(--surface-page)] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-extrabold text-[var(--fl-ink)]">
                        {v.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(v.code)}
                        className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--fl-border-strong)] bg-[var(--fl-surface)] px-3 text-xs font-bold text-[var(--fl-ink)] hover:bg-[var(--fl-pastel-pink)] transition-colors cursor-pointer"
                      >
                        {copiedCode === v.code ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#5C6621]" /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Sao chép
                          </>
                        )}
                      </button>
                    </div>
                    <div className="text-sm font-semibold text-[var(--fl-ink-2)]">{v.title}</div>
                    <div className="text-xs text-[var(--fl-muted)]">
                      Hạn dùng: {formatDateVi(v.expiresAt)}
                    </div>
                  </div>
                ))}
                <Link
                  href="/vouchers"
                  className="block pt-1 text-center text-sm font-bold text-[#10083F] dark:text-[#F8C9D0] hover:underline"
                >
                  Xem tất cả {cust.vouchersTotalCount} mã giảm giá →
                </Link>
              </div>
            )
          ) : cust.recentOrders.length === 0 ? (
            <div className="py-7 px-3 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--fl-pastel-peach)] text-[#9A4B1A]">
                <Package className="h-6 w-6" />
              </div>
              <p className="text-[15px] font-bold text-[var(--fl-ink)]">
                Bạn chưa đặt đơn hàng nào
              </p>
              <p className="text-sm text-[var(--fl-muted)]">
                Khi đặt bánh, tiến trình giao và mã đơn sẽ hiển thị tại đây.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cust.recentOrders.slice(0, 4).map((o) => (
                <Link
                  key={o.id}
                  href={`/orders/${o.orderCode}`}
                  className="block rounded-2xl border border-[var(--fl-border)] bg-[var(--surface-page)] p-3.5 hover:border-[#EABAC2] transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-extrabold text-[var(--fl-ink)] tabular-nums">
                      {o.orderCode}
                    </span>
                    <span className="font-extrabold text-[var(--fl-ink)] tabular-nums">
                      {formatVnd(o.totalVnd)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[var(--fl-muted)]">
                    <span>{orderStatusVi(o.status)}</span>
                    <span>{formatDateVi(o.createdAt)}</span>
                  </div>
                </Link>
              ))}
              <Link
                href="/orders"
                className="block pt-1 text-center text-sm font-bold text-[#10083F] dark:text-[#F8C9D0] hover:underline"
              >
                Xem toàn bộ lịch sử đơn →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Fluenta "Grow your circle" Action Card -> Thao tác nhanh */}
      <section className="rounded-[20px] border border-[var(--fl-border)] bg-[var(--fl-surface)] p-5 shadow-[var(--shadow-card)]">
        <h2 className="text-[18px] font-extrabold text-[var(--fl-ink)] mb-4">
          Thao tác nhanh
        </h2>
        <div className="divide-y divide-[var(--fl-border)]">
          {quickActions.map((act) => (
            <Link
              key={act.id}
              href={act.href}
              className="group flex min-h-[54px] items-center gap-3.5 py-2.5 rounded-xl hover:bg-[var(--surface-muted)]/65 px-2 -mx-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#10083F]"
            >
              <span
                className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl ${TONE_BG[act.tone]}`}
              >
                <ActionIcon icon={act.icon} />
              </span>
              <span className="flex-1 text-[15px] font-bold text-[var(--fl-ink)]">
                {act.label}
              </span>
              <ChevronRight className="h-4 w-4 text-[var(--fl-muted)] transition-transform group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      </section>

      {/* Fluenta Compact Muted Footer Links */}
      <footer className="flex flex-wrap justify-center gap-x-4 gap-y-2 px-2 pt-1 text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--fl-muted)]">
        <Link href="/menu" className="hover:text-[var(--fl-ink)]">Thực đơn</Link>
        <Link href="/policies" className="hover:text-[var(--fl-ink)]">Chính sách</Link>
        <Link href="/contact" className="hover:text-[var(--fl-ink)]">Liên hệ</Link>
        <Link href="/install" className="hover:text-[var(--fl-ink)]">Cài ứng dụng</Link>
        <Link href="/account" className="hover:text-[var(--fl-ink)]">Hồ sơ</Link>
      </footer>
    </aside>
  );
}
