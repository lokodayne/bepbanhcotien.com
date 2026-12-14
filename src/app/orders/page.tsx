"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Package } from "lucide-react";
import { Card, EmptyState, Pagination, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateTimeVi, formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface OrderListItem {
  id: string;
  orderCode: string;
  status: string;
  paymentStatus: string;
  totalVnd: number;
  createdAt: string;
  items: Array<{ id: string; productNameSnapshot: string; quantity: number }>;
}

export default function OrdersListPage() {
  const router = useRouter();
  const { user, authLoading, t } = useApp();
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/orders");
      return;
    }
    setLoading(true);
    fetch(`/api/orders?page=${page}&limit=10&status=${statusFilter}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setOrders(d.orders || []);
        setTotal(d.total || 0);
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, page, statusFilter, router]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif-heading text-4xl font-bold">Đơn hàng của tôi</h1>
        <div className="w-56">
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Lọc trạng thái đơn hàng"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="PENDING_CONFIRMATION">Chờ xác nhận</option>
            <option value="CONFIRMED">Đã xác nhận</option>
            <option value="PREPARING">Đang chuẩn bị</option>
            <option value="OUT_FOR_DELIVERY">Đang giao</option>
            <option value="DELIVERED">Đã giao</option>
            <option value="CANCELLED">Đã hủy</option>
            <option value="REJECTED">Đã từ chối</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package className="h-10 w-10" />}
          title="Chưa có đơn hàng nào"
          description="Đơn hàng của bạn sẽ hiển thị tại đây ngay sau khi đặt bánh."
          action={
            <Link href="/menu" className="inline-flex h-10 items-center rounded-full bg-[#10083F] px-5 text-xs font-bold text-white">
              Đặt bánh ngay
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link key={o.id} href={`/orders/${o.orderCode}`} className="block">
              <Card className="p-5 hover:border-[#10083F]/40 transition">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-base tabular-nums">{o.orderCode}</span>
                    <span className="ml-3 text-xs text-[var(--text-muted)]">{formatDateTimeVi(o.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      label={t.paymentStatus[o.paymentStatus as keyof typeof t.paymentStatus] || o.paymentStatus}
                      tone={o.paymentStatus === "PAID" ? "success" : "warn"}
                    />
                    <StatusBadge
                      label={t.orderStatus[o.status as keyof typeof t.orderStatus] || o.status}
                      tone={o.status === "DELIVERED" ? "success" : o.status === "CANCELLED" || o.status === "REJECTED" ? "danger" : "info"}
                    />
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-[var(--text-secondary)] truncate max-w-xl">
                    {o.items.map((i) => `${i.productNameSnapshot} ×${i.quantity}`).join(", ")}
                  </span>
                  <span className="font-bold text-[#10083F] dark:text-[#F8C9D0] tabular-nums">
                    {formatVnd(o.totalVnd)}
                  </span>
                </div>
              </Card>
            </Link>
          ))}
          <Pagination page={page} total={total} limit={10} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
