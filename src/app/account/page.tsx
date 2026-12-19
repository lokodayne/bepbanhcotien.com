"use client";

import "@/components/ux/motion60.css";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Coins,
  Bell,
  Calendar,
  CreditCard,
  Gift,
  Package,
  Settings,
  ShoppingBag,
  Ticket,
  User as UserIcon,
} from "lucide-react";
import { EmptyState, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { VoucherTicketCard, type VoucherTicketData } from "@/components/ux/VoucherTicketCard";
import { formatDateVi, formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface ProfilePayload {
  profile: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    avatarUrl: string | null;
    role: string;
    createdAt: string;
    providers: string[];
  };
  stats: {
    totalOrders: number;
    totalSpentVnd: number;
    rewardPoints: number;
    activeVouchersCount: number;
  };
  recentOrders: Array<{
    id: string;
    orderCode: string;
    status: string;
    paymentStatus: string;
    totalVnd: number;
    createdAt: string;
    items: Array<{ id: string; productNameSnapshot: string; quantity: number }>;
  }>;
  vouchers: VoucherTicketData[];
  recentActivity: Array<{
    id: string;
    title: string;
    body: string;
    createdAt: string;
  }>;
}

export default function AccountProfilePage() {
  const router = useRouter();
  const { user, authLoading, t } = useApp();
  const [data, setData] = useState<ProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [railTab, setRailTab] = useState<"vouchers" | "activity">("vouchers");

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/account");
      return;
    }
    fetch("/api/account/profile", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  if (loading || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <Skeleton className="h-[520px] w-full" />
      </div>
    );
  }

  const { profile, stats, recentOrders, vouchers, recentActivity } = data;
  const initials = profile.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleText =
    profile.role === "FOUNDER"
      ? "Chủ bếp"
      : profile.role === "ADMIN"
      ? "Quản trị viên"
      : profile.role === "STAFF"
      ? "Nhân viên"
      : "Khách hàng";

  return (
    <div className="mx-auto max-w-[1360px] grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_360px] min-h-[82vh]">
      {/* Left Sidebar (Otterly pattern — Light Pastel) */}
      <aside className="border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--surface-sidebar)] p-5 space-y-5">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)] px-3">
          Tài khoản của tôi
        </div>
        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
          {[
            { href: "/account", label: "Hồ sơ", icon: UserIcon, active: true },
            { href: "/dashboard", label: "Tổng quan", icon: CreditCard, active: false },
            { href: "/orders", label: "Đơn hàng", icon: Package, active: false },
            { href: "/vouchers", label: "Mã giảm giá", icon: Ticket, active: false },
            { href: "/rewards", label: "Ví TiênCoins", icon: Coins, active: false },
            { href: "/account/settings", label: "Cài đặt", icon: Settings, active: false },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[44px] items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-[14px] font-bold shrink-0 border transition ${
                item.active
                  ? "bg-[#F6DDE0] border-[#EABAC2] text-[#10083F]"
                  : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
              }`}
            >
              <item.icon className="h-[18px] w-[18px]" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main Column (Otterly center — Light Pastel) */}
      <main className="p-5 sm:p-8 lg:px-10 max-w-[860px] w-full mx-auto space-y-8">
        {/* Soft Pastel Hero Banner */}
        <div className="relative h-48 sm:h-52 rounded-[20px] border border-[#EABAC2]/60 bg-gradient-to-br from-[#F6DDE0] via-[#FCEBED] to-[#FFF3E8] overflow-hidden flex items-end justify-center p-6">
          <span className="absolute top-4 right-5 rounded-full bg-white/95 border border-[#10083F]/10 px-4 py-1.5 text-xs font-extrabold text-[#10083F] shadow-xs">
            {roleText}
          </span>
          <div className="h-28 w-28 rounded-full border-4 border-white bg-[#FFF9F5] shadow-md overflow-hidden flex items-center justify-center">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatarUrl} alt={profile.name} className="h-full w-full object-cover" />
            ) : (
              <span className="text-3xl font-extrabold text-[#10083F]">{initials}</span>
            )}
          </div>
        </div>

        {/* Identity */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-serif-heading text-3xl font-bold text-[var(--text-primary)]">
                {profile.name}
              </h1>
              <p className="text-sm font-medium text-[var(--text-muted)]">{profile.email}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Calendar className="h-3.5 w-3.5" /> Tham gia từ {formatDateVi(profile.createdAt)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/menu"
                className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#10083F] px-5 text-xs font-extrabold uppercase tracking-wider text-white shadow-[0_3px_0_#07031E] hover:brightness-110 transition"
              >
                <ShoppingBag className="h-4 w-4" /> Đặt bánh ngay
              </Link>
              <Link
                href="/account/settings"
                className="inline-flex h-11 items-center justify-center rounded-2xl border-2 border-[var(--border-strong)] px-4 text-xs font-bold hover:bg-[var(--surface-muted)]"
              >
                Chỉnh sửa
              </Link>
            </div>
          </div>
        </section>

        <hr className="border-t-2 border-[var(--border-subtle)]" />

        {/* Statistics 2x2 Grid (100% Real DB Data) */}
        <section className="space-y-4">
          <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
            Thống kê tài khoản
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#EABAC2] bg-[#FDF2F4] p-5 text-[#10083F] flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-white flex items-center justify-center shadow-2xs">
                <Package className="h-5 w-5 text-[#10083F]" />
              </div>
              <div>
                <div className="text-2xl font-extrabold tabular-nums">{stats.totalOrders}</div>
                <div className="text-sm font-semibold text-[#3E3752]">Tổng đơn hàng</div>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-[#F6DDE0] flex items-center justify-center">
                <CreditCard className="h-5 w-5 text-[#10083F]" />
              </div>
              <div>
                <div className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                  {formatVnd(stats.totalSpentVnd)}
                </div>
                <div className="text-xs font-medium text-[var(--text-muted)]">Chi tiêu đã thanh toán</div>
              </div>
            </div>

            <Link
              href="/rewards"
              className="m60-press-sm rounded-2xl border-2 border-[#F0C98B] bg-gradient-to-br from-[#FFF4E0] to-[#FFE9C7] p-5 flex items-center gap-4 hover:from-[#FFEFD4] hover:to-[#FFE1B3] transition-colors dark:border-[#7A5A1E] dark:from-[#3A2E16] dark:to-[#2E2411]"
            >
              <div className="h-11 w-11 rounded-xl bg-white/80 dark:bg-white/10 flex items-center justify-center">
                <Coins className="h-5 w-5 text-[#D97706]" />
              </div>
              <div className="min-w-0">
                <div className="text-2xl font-extrabold tabular-nums text-[#8A5A09] dark:text-[#FBD89B]">
                  {stats.rewardPoints.toLocaleString("vi-VN")} xu
                </div>
                <div className="text-xs font-bold text-[#8A5A09]/80 dark:text-[#FBD89B]/80">
                  Ví TiênCoins · 1 xu = 1đ · Bấm để điểm danh
                </div>
              </div>
            </Link>

            <div className="rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 flex items-center gap-4">
              <div className="h-11 w-11 rounded-xl bg-[#F6DDE0] flex items-center justify-center">
                <Gift className="h-5 w-5 text-[#10083F]" />
              </div>
              <div>
                <div className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                  {stats.activeVouchersCount}
                </div>
                <div className="text-xs font-medium text-[var(--text-muted)]">Mã giảm giá còn dùng</div>
              </div>
            </div>
          </div>
        </section>

        {/* Recent Orders */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
              Đơn hàng gần đây
            </h2>
            <Link href="/orders" className="text-xs font-bold text-[#10083F] dark:text-[#F8C9D0] hover:underline">
              Xem tất cả →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<Package className="h-8 w-8" />}
              title="Bạn chưa có đơn hàng nào"
              description="Khi bạn đặt bánh tại Bếp Bánh Cô Tiên, lịch sử đơn hàng và trạng thái giao sẽ hiển thị tại đây."
              action={
                <Link href="/menu" className="inline-flex h-10 items-center rounded-full bg-[#10083F] px-5 text-xs font-bold text-white">
                  Khám phá thực đơn
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {recentOrders.slice(0, 5).map((o) => (
                <Link
                  key={o.id}
                  href={`/orders/${o.orderCode}`}
                  className="block rounded-2xl border-2 border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 hover:border-[#10083F]/40 transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm tabular-nums">{o.orderCode}</span>
                      <span className="ml-2 text-xs text-[var(--text-muted)]">{formatDateVi(o.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        label={t.orderStatus[o.status as keyof typeof t.orderStatus] || o.status}
                        tone={o.status === "DELIVERED" ? "success" : o.status === "CANCELLED" || o.status === "REJECTED" ? "danger" : "info"}
                      />
                      <span className="font-bold text-sm tabular-nums">{formatVnd(o.totalVnd)}</span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)] truncate">
                    {o.items.map((i) => `${i.productNameSnapshot} ×${i.quantity}`).join(", ")}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Right Rail (Otterly pattern) */}
      <aside className="p-5 sm:p-6 xl:pl-0 space-y-6">
        <div className="flex items-center justify-between px-2 text-sm font-extrabold">
          <span className="inline-flex items-center gap-1.5">
            <Coins className="h-4 w-4 text-[#D97706]" /> {stats.rewardPoints.toLocaleString("vi-VN")} xu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ticket className="h-4 w-4 text-[#10083F] dark:text-[#F8C9D0]" /> {stats.activeVouchersCount} mã giảm giá
          </span>
        </div>

        <div className="rounded-[18px] border-2 border-[var(--border-subtle)] bg-[var(--surface-card)] overflow-hidden">
          <div className="flex border-b-2 border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setRailTab("vouchers")}
              className={`flex-1 py-3.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer relative ${
                railTab === "vouchers" ? "text-[#10083F] dark:text-[#F8C9D0]" : "text-[var(--text-muted)]"
              }`}
            >
              Mã giảm giá ({vouchers.length})
              {railTab === "vouchers" ? (
                <span className="absolute inset-x-0 -bottom-0.5 h-[3px] bg-[#10083F] dark:bg-[#F8C9D0]" />
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setRailTab("activity")}
              className={`flex-1 py-3.5 text-xs font-extrabold uppercase tracking-wider cursor-pointer relative ${
                railTab === "activity" ? "text-[#10083F] dark:text-[#F8C9D0]" : "text-[var(--text-muted)]"
              }`}
            >
              Hoạt động
              {railTab === "activity" ? (
                <span className="absolute inset-x-0 -bottom-0.5 h-[3px] bg-[#10083F] dark:bg-[#F8C9D0]" />
              ) : null}
            </button>
          </div>

          <div className="p-4 space-y-3">
            {railTab === "vouchers" ? (
              vouchers.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                  Hiện chưa có voucher khả dụng.
                </p>
              ) : (
                vouchers.slice(0, 4).map((v) => (
                  <VoucherTicketCard
                    key={v.id}
                    voucher={{ ...v, ownerName: profile.name }}
                    onSelect={() => {
                      navigator.clipboard?.writeText(v.code).catch(() => {});
                    }}
                  />
                ))
              )
            ) : recentActivity.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                Chưa có lịch sử hoạt động.
              </p>
            ) : (
              recentActivity.slice(0, 5).map((act) => (
                <div key={act.id} className="flex items-start gap-2.5 text-xs py-1.5 border-b last:border-0 border-[var(--border-subtle)]">
                  <Bell className="h-3.5 w-3.5 mt-0.5 text-[var(--text-muted)] shrink-0" />
                  <div>
                    <div className="font-semibold">{act.title}</div>
                    <div className="text-[var(--text-muted)]">{formatDateVi(act.createdAt)}</div>
                  </div>
                </div>
              ))
            )}
          </div>

          <Link
            href={railTab === "vouchers" ? "/vouchers" : "/orders"}
            className="flex items-center justify-between border-t-2 border-[var(--border-subtle)] px-5 py-3.5 text-xs font-extrabold hover:bg-[var(--surface-muted)]"
          >
            <span>{railTab === "vouchers" ? "Mở kho mã giảm giá" : "Xem tất cả đơn hàng"}</span>
            <span>→</span>
          </Link>
        </div>
      </aside>
    </div>
  );
}
