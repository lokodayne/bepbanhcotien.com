"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Card, Input, Pagination, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateTimeVi, formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface FounderOrderRow {
  id: string;
  orderCode: string;
  status: string;
  paymentStatus: string;
  recipientName: string;
  recipientPhone: string;
  totalVnd: number;
  createdAt: string;
}

export default function FounderOrdersPage() {
  const { t } = useApp();
  const [orders, setOrders] = useState<FounderOrderRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "20", status });
    if (q.trim()) params.set("q", q.trim());
    fetch(`/api/founder/orders?${params.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setOrders(d.orders || []);
        setTotal(d.total || 0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status, q]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif-heading text-3xl font-bold">Quản lý đơn hàng &amp; VietQR</h1>
        <div className="flex flex-wrap gap-3">
          <div className="w-60">
            <Input
              placeholder="Tìm mã đơn, tên, SĐT..."
              value={q}
              onChange={(e) => {
                setPage(1);
                setQ(e.target.value);
              }}
            />
          </div>
          <div className="w-48">
            <Select
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PENDING_CONFIRMATION">Chờ xác nhận</option>
              <option value="CONFIRMED">Đã xác nhận</option>
              <option value="PREPARING">Đang chuẩn bị</option>
              <option value="READY_FOR_DELIVERY">Sẵn sàng giao</option>
              <option value="OUT_FOR_DELIVERY">Đang giao</option>
              <option value="DELIVERED">Đã giao</option>
              <option value="REJECTED">Đã từ chối</option>
              <option value="CANCELLED">Đã hủy</option>
            </Select>
          </div>
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="p-4">Mã đơn</th>
                <th className="p-4">Khách nhận</th>
                <th className="p-4">Trạng thái đơn</th>
                <th className="p-4">Thanh toán VietQR</th>
                <th className="p-4 text-right">Tổng tiền</th>
                <th className="p-4">Ngày đặt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-[var(--surface-muted)]/30">
                  <td className="p-4 font-bold">
                    <Link href={`/founder/orders/${o.orderCode}`} className="text-[#10083F] dark:text-[#F8C9D0] underline">
                      {o.orderCode}
                    </Link>
                  </td>
                  <td className="p-4">
                    <div className="font-semibold">{o.recipientName}</div>
                    <div className="text-xs text-[var(--text-muted)]">{o.recipientPhone}</div>
                  </td>
                  <td className="p-4">
                    <StatusBadge
                      label={t.orderStatus[o.status as keyof typeof t.orderStatus] || o.status}
                      tone={o.status === "DELIVERED" ? "success" : o.status === "CANCELLED" || o.status === "REJECTED" ? "danger" : "info"}
                    />
                  </td>
                  <td className="p-4">
                    <StatusBadge
                      label={t.paymentStatus[o.paymentStatus as keyof typeof t.paymentStatus] || o.paymentStatus}
                      tone={o.paymentStatus === "PAID" ? "success" : "warn"}
                    />
                  </td>
                  <td className="p-4 text-right font-bold tabular-nums">{formatVnd(o.totalVnd)}</td>
                  <td className="p-4 text-xs text-[var(--text-muted)]">{formatDateTimeVi(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4">
            <Pagination page={page} total={total} limit={20} onPageChange={setPage} />
          </div>
        </Card>
      )}
    </div>
  );
}
