"use client";

import React, { useEffect, useState } from "react";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";
import {
  VoucherTicketCard,
  VoucherTicketSkeleton,
} from "@/components/ux/VoucherTicketCard";

interface VoucherRow {
  id: string;
  code: string;
  title: string;
  discountType: "PERCENT" | "FREE_SHIPPING" | "FIXED_VND";
  discountValue: number;
  maxDiscountVnd: number | null;
  minOrderVnd?: number;
  isActive: boolean;
  expiresAt: string;
  owner?: { id: string; email: string; name: string } | null;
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
  const [expiresAt, setExpiresAt] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );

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
      toast(d.error || "Tạo mã giảm giá thất bại.", "error");
      return;
    }
    toast(`Đã tạo mã giảm giá ${d.voucher.code}`, "success");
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
    toast("Đã xóa mã giảm giá.", "info");
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif-heading text-3xl font-bold">Quản lý Mã giảm giá</h1>

      <Card className="p-6">
        <h2 className="font-serif-heading text-xl font-bold mb-4">Tạo mã giảm giá mới</h2>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Mã ưu đãi"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="COTIEN15"
          />
          <Input
            label="Tiêu đề"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ưu đãi cuối tuần"
          />
          <Select label="Loại giảm" value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
            <option value="PERCENT">Phần trăm (%)</option>
            <option value="FREE_SHIPPING">Miễn phí giao hàng</option>
            <option value="FIXED_VND">Số tiền cố định (đ)</option>
          </Select>
          <Input
            label="Giá trị giảm"
            type="number"
            required
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
          />
          <Input
            label="Giảm tối đa (đ)"
            type="number"
            value={maxDiscountVnd}
            onChange={(e) => setMaxDiscountVnd(e.target.value)}
          />
          <Input
            label="Đơn tối thiểu (đ)"
            type="number"
            value={minOrderVnd}
            onChange={(e) => setMinOrderVnd(e.target.value)}
          />
          <Input
            label="Ngày hết hạn"
            type="date"
            required
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
          <div className="sm:col-span-2 flex items-end">
            <Button type="submit">Tạo mã giảm giá</Button>
          </div>
        </form>
      </Card>

      {loading ? (
        <VoucherTicketSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {vouchers.map((v) => (
            <VoucherTicketCard
              key={v.id}
              voucher={{
                id: v.id,
                code: v.code,
                title: v.title,
                discountType: v.discountType,
                discountValue: v.discountValue,
                maxDiscountVnd: v.maxDiscountVnd,
                minOrderVnd: v.minOrderVnd,
                expiresAt: v.expiresAt,
                isActive: v.isActive,
                isExpired: new Date(v.expiresAt).getTime() <= Date.now(),
                ownerName: v.owner?.name || "Toàn bộ khách hàng",
                usageText: `Đã dùng: ${v._count.redemptions} lượt`,
              }}
              actions={
                <>
                  <Button size="sm" variant="outline" onClick={() => toggleActive(v)}>
                    {v.isActive ? "Tạm dừng" : "Kích hoạt"}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => softDelete(v.id)}>
                    Xóa
                  </Button>
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
