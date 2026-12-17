"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Minus, Plus, QrCode, ShoppingBag, Trash2, X } from "lucide-react";
import { useApp } from "@/components/providers/AppProviders";
import { EASE_CALM } from "@/components/ui/MotionWrappers";
import { formatVnd } from "@/lib/utils";

interface CartDrawerItem {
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

export function CartDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const { setCartCountDirect, toast } = useApp();
  const [items, setItems] = useState<CartDrawerItem[]>([]);
  const [subtotalVnd, setSubtotalVnd] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        setItems(d.items || []);
        setSubtotalVnd(d.subtotalVnd || 0);
        if (typeof d.itemCount === "number") {
          setCartCountDirect(d.itemCount);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [setCartCountDirect]);

  useEffect(() => {
    if (open) {
      void loadItems();
    }
  }, [open, loadItems]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  const updateQty = async (item: CartDrawerItem, delta: number) => {
    const nextQty = item.quantity + delta;
    if (nextQty <= 0) {
      await removeItem(item.id);
      return;
    }
    if (item.trackInventory && nextQty > item.stock) {
      toast(`Sản phẩm "${item.name}" chỉ còn ${item.stock} phần.`, "error");
      return;
    }

    // Optimistic update
    const prev = items;
    const optimistic = items.map((i) =>
      i.id === item.id
        ? { ...i, quantity: nextQty, lineTotalVnd: i.unitPriceVnd * nextQty }
        : i
    );
    setItems(optimistic);
    setSubtotalVnd(optimistic.reduce((s, i) => s + i.lineTotalVnd, 0));
    setCartCountDirect(optimistic.reduce((s, i) => s + i.quantity, 0));

    const res = await fetch(`/api/cart/items/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity: nextQty }),
    });
    if (!res.ok) {
      setItems(prev);
      setSubtotalVnd(prev.reduce((s, i) => s + i.lineTotalVnd, 0));
      setCartCountDirect(prev.reduce((s, i) => s + i.quantity, 0));
      const d = await res.json();
      toast(d.error || "Không thể cập nhật số lượng.", "error");
    }
  };

  const removeItem = async (id: string) => {
    const prev = items;
    const optimistic = items.filter((i) => i.id !== id);
    setItems(optimistic);
    setSubtotalVnd(optimistic.reduce((s, i) => s + i.lineTotalVnd, 0));
    setCartCountDirect(optimistic.reduce((s, i) => s + i.quantity, 0));

    const res = await fetch(`/api/cart/items/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setItems(prev);
      setSubtotalVnd(prev.reduce((s, i) => s + i.lineTotalVnd, 0));
      setCartCountDirect(prev.reduce((s, i) => s + i.quantity, 0));
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[70] flex justify-end no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Giỏ hàng nhanh"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#10083F]/45 backdrop-blur-xs"
          />

          <motion.aside
            initial={reduced ? { opacity: 1 } : { x: "100%" }}
            animate={{ x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: reduced ? 0 : 0.24, ease: EASE_CALM }}
            className="relative z-10 flex h-full w-full max-w-[420px] flex-col bg-[var(--surface-card)] border-l border-[var(--border-subtle)] shadow-[var(--shadow-modal)]"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F6DDE0] text-[#10083F]">
                  <ShoppingBag className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                    Giỏ hàng của bạn
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    {items.reduce((s, i) => s + i.quantity, 0)} phần bánh đã chọn
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng giỏ hàng"
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loading && items.length === 0 ? (
                <div className="space-y-3">
                  {[0, 1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-20 rounded-2xl bg-[var(--surface-muted)] animate-pulse"
                    />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="py-16 text-center space-y-4">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FDF2F4] text-[#10083F]">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-base text-[var(--text-primary)]">
                      Giỏ hàng đang trống
                    </p>
                    <p className="text-xs text-[var(--text-muted)] max-w-[24ch] mx-auto">
                      Hãy chọn những chiếc bánh thơm ngon từ thực đơn 14 món của Bếp.
                    </p>
                  </div>
                  <Link
                    href="/menu"
                    onClick={onClose}
                    className="inline-flex h-10 items-center rounded-full bg-[#10083F] px-5 text-xs font-bold text-white"
                  >
                    Xem thực đơn ngay
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-page)] p-3"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.thumbUrl || "/brand/logo.png"}
                      alt={item.name}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover bg-white"
                    />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/menu/${item.slug}`}
                        onClick={onClose}
                        className="text-sm font-bold text-[var(--text-primary)] hover:underline line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <div className="text-xs font-extrabold text-[#10083F] dark:text-[#F8C9D0] tabular-nums mt-0.5">
                        {formatVnd(item.lineTotalVnd)}
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)]">
                          <button
                            type="button"
                            onClick={() => updateQty(item, -1)}
                            aria-label={`Giảm ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-l-full hover:bg-[var(--surface-muted)] cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-extrabold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item, 1)}
                            aria-label={`Tăng ${item.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-r-full hover:bg-[var(--surface-muted)] cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Xóa ${item.name}`}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-full cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 ? (
              <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--text-secondary)]">Tạm tính tiền bánh</span>
                  <span className="text-lg font-extrabold text-[#10083F] dark:text-[#F8C9D0] tabular-nums">
                    {formatVnd(subtotalVnd)}
                  </span>
                </div>
                <p className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-muted)]">
                  <QrCode className="h-3.5 w-3.5 text-[#5C6621] shrink-0" />
                  Áp dụng mã giảm giá &amp; thanh toán VietQR ở bước tiếp theo.
                </p>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <Link
                    href="/cart"
                    onClick={onClose}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-[var(--border-strong)] text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                  >
                    Xem giỏ hàng
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={onClose}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#10083F] text-xs font-bold text-white hover:bg-[#1D125E] dark:bg-[#F6DDE0] dark:text-[#10083F]"
                  >
                    Đặt bánh ngay <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ) : null}
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
