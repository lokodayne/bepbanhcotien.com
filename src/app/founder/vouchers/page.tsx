"use client";

import React, { useEffect, useState } from "react";
import { Button, Card, Input, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateVi } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface VoucherRow {
  id: string;
  code: string;
  title: string;
  discountType: string;
  discountValue: number;
  maxDiscountVnd: number | null;
  isActive: boolean;
  expiresAt: string;
  _count: { redemptions: number };
}

export default function FounderVouchersPage() {
  const { toast } = useApp();
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [discountType, setDiscountType] = useState("PERCENT");
  const [discountValue, setDiscountValue] = useState("15");
  const [maxDiscountVnd, setMaxDiscountVnd] = useState("45000");
  const [minOrderVnd, setMinOrderVnd] = useState("0");
  const [expiresAt, setExpiresAt] = useState(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));

  const load = () => {
    fetch("/api/founder/vouchers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setVouchers(d.vouchers || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/founder/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        title,
        discountType,
        discountValue: Number(discountValue),
        maxDiscountVnd: maxDiscountVnd ? Number(maxDiscountVnd) : null,
        minOrderVnd: Number(minOrderVnd || 0),
        expiresAt: new Date(`${expiresAt}T23:59:59+07:00`).toISOString(),
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Tạo voucher thất bại.", "error");
      return;
    }
    toast(`Đã tạo voucher ${d.voucher.code}`, "success");
    setCode("");
    setTitle("");
    load();
  };

  const toggleActive = async (v: VoucherRow) => {
    await fetch(`/api/founder/vouchers/${v.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !v.isActive }),
    });
    load();
  };

  const softDelete = async (id: string) => {
    await fetch(`/api/founder/vouchers/${id}`, { method: "DELETE" });
    toast("Đã xóa mềm voucher.", "info");
    load();
  };

  if (loading) return <Skeleton className="h-72 w-full" />;

  return (
    <div className="space-y-6">
      <h1 className="font-serif-heading text-3xl font-bold">Quản lý Voucher</h1>

      <Card className="p-6">
        <h2 className="font-serif-heading text-xl font-bold mb-4">Tạo voucher mới</h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input label="Mã voucher" required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="COTIEN15" />
          <Input label="Tiêu đề" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ưu đãi cuối tuần" />
          <Select label="Loại giảm" value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
            <option value="PERCENT">Phần trăm (%)</option>
            <option value="FREE_SHIPPING">Miễn phí giao hàng</option>
            <option value="FIXED_VND">Số tiền cố định (đ)</option>
          </Select>
          <Input label="Giá trị giảm" type="number" required value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
          <Input label="Giảm tối đa (đ)" type="number" value={maxDiscountVnd} onChange={(e) => setMaxDiscountVnd(e.target.value)} />
          <Input label="Đơn tối thiểu (đ)" type="number" value={minOrderVnd} onChange={(e) => setMinOrderVnd(e.target.value)} />
          <Input label="Ngày hết hạn" type="date" required value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
          <div className="sm:col-span-2 flex items-end">
            <Button type="submit">Tạo voucher</Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 text-xs uppercase text-[var(--text-muted)]">
            <tr>
              <th className="p-4">Mã</th>
              <th className="p-4">Tiêu đề</th>
              <th className="p-4">Đã dùng</th>
              <th className="p-4">Hết hạn</th>
              <th className="p-4">Trạng thái</th>
              <th className="p-4">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {vouchers.map((v) => (
              <tr key={v.id}>
                <td className="p-4 font-mono font-bold">{v.code}</td>
                <td className="p-4">{v.title}</td>
                <td className="p-4 tabular-nums">{v._count.redemptions}</td>
                <td className="p-4 text-xs">{formatDateVi(v.expiresAt)}</td>
                <td className="p-4">
                  <StatusBadge label={v.isActive ? "Hoạt động" : "Tạm dừng"} tone={v.isActive ? "success" : "warn"} />
                </td>
                <td className="p-4 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => toggleActive(v)}>
                    {v.isActive ? "Tạm dừng" : "Kích hoạt"}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => softDelete(v.id)}>
                    Xóa
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
