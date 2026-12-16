"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Card, EmptyState, Skeleton } from "@/components/ui/primitives";
import { CheckoutSteps } from "@/components/ux/CheckoutSteps";
import { formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface CartItemRow {
  id: string;
  productId: string;
  slug: string;
  name: string;
  unitPriceVnd: number;
  quantity: number;
  lineTotalVnd: number;
  stock: number;
  trackInventory: boolean;
  thumbUrl: string | null;
}

export default function CartPage() {
  const { refreshCart, toast } = useApp();
  const [items, setItems] = useState<CartItemRow[]>([]);
  const [subtotalVnd, setSubtotalVnd] = useState(0);
  const [shippingFeeVnd, setShippingFeeVnd] = useState(25000);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadCart = async () => {
    try {
      const [cRes, pRes] = await Promise.all([
        fetch("/api/cart", { cache: "no-store" }),
        fetch("/api/policies-config", { cache: "no-store" }),
      ]);
      if (cRes.ok) {
        const d = await cRes.json();
        setItems(d.items || []);
        setSubtotalVnd(d.subtotalVnd || 0);
      }
      if (pRes.ok) {
        const p = await pRes.json();
        setShippingFeeVnd(p.delivery?.baseShippingFeeVnd ?? 25000);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const updateQty = async (itemId: string, nextQty: number) => {
    setBusyId(itemId);
    try {
      const res = await fetch(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quantity: nextQty }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Không thể cập nhật số lượng.", "error");
        return;
      }
      await loadCart();
      await refreshCart();
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (itemId: string) => {
    setBusyId(itemId);
    try {
      await fetch(`/api/cart/items/${itemId}`, { method: "DELETE" });
      await loadCart();
      await refreshCart();
      toast("Đã bỏ món bánh khỏi giỏ hàng.", "info");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <CheckoutSteps currentStep={0} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)]">
          Giỏ hàng của bạn
        </h1>
        <Link
          href="/menu"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] px-4 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Chọn thêm bánh
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="h-10 w-10" />}
          title="Giỏ hàng đang trống"
          description="Hãy mở thực đơn 14 món bánh và bấm Thêm vào giỏ để bắt đầu đặt hàng."
          action={
            <Link
              href="/menu"
              className="inline-flex min-h-[46px] items-center rounded-full bg-[#10083F] px-6 text-[15px] font-bold text-white hover:bg-[#1D125E]"
            >
              Xem thực đơn 14 món
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-8 space-y-3">
            {items.map((item) => {
              const busy = busyId === item.id;
              return (
                <Card key={item.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-20 w-20 shrink-0 rounded-2xl bg-[var(--surface-muted)] overflow-hidden flex items-center justify-center text-xs font-semibold text-[var(--text-muted)]">
                      {item.thumbUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.thumbUrl} alt={item.name} className="h-full w-full object-cover" />
                      ) : (
                        "Bánh"
                      )}
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/menu/${item.slug}`}
                        className="font-display text-[17.5px] font-bold text-[var(--text-primary)] hover:underline block truncate"
                      >
                        {item.name}
                      </Link>
                      <p className="text-[15px] font-semibold text-[var(--text-secondary)] tabular-nums mt-0.5">
                        {formatVnd(item.unitPriceVnd)} / phần
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-page)]">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateQty(item.id, item.quantity - 1)}
                        aria-label={`Giảm số lượng ${item.name}`}
                        className="h-11 w-11 flex items-center justify-center rounded-l-full cursor-pointer hover:bg-[var(--surface-muted)] disabled:opacity-45"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-9 text-center text-[15px] font-extrabold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => updateQty(item.id, item.quantity + 1)}
                        aria-label={`Tăng số lượng ${item.name}`}
                        className="h-11 w-11 flex items-center justify-center rounded-r-full cursor-pointer hover:bg-[var(--surface-muted)] disabled:opacity-45"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="w-24 text-right text-[15.5px] font-extrabold tabular-nums text-[var(--text-primary)]">
                      {formatVnd(item.lineTotalVnd)}
                    </div>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => removeItem(item.id)}
                      aria-label={`Xóa ${item.name} khỏi giỏ`}
                      className="h-11 w-11 flex items-center justify-center rounded-full text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-45"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card className="lg:col-span-4 p-6 space-y-4">
            <h2 className="font-display text-xl font-extrabold">Tạm tính đơn hàng</h2>
            <div className="space-y-2.5 text-[15px]">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Tiền bánh</span>
                <span className="font-bold tabular-nums">{formatVnd(subtotalVnd)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Phí giao dự kiến</span>
                <span className="font-bold tabular-nums">{formatVnd(shippingFeeVnd)}</span>
              </div>
              <div className="border-t border-[var(--border-subtle)] pt-3 flex justify-between text-[17px] font-extrabold">
                <span>Tổng tạm tính</span>
                <span className="tabular-nums text-[#10083F] dark:text-[#F8C9D0]">
                  {formatVnd(subtotalVnd + shippingFeeVnd)}
                </span>
              </div>
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Bạn có thể chọn mã giảm giá sẵn có ở bước đặt hàng tiếp theo.
            </p>
            <Link
              href="/checkout"
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#10083F] text-[15.5px] font-bold text-white hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] dark:bg-[#F6DDE0] dark:text-[#10083F]"
            >
              Tiến hành đặt bánh
            </Link>
          </Card>
        </div>
      )}
    </div>
  );
}
