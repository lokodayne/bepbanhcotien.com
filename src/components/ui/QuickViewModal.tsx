"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Eye, Minus, Plus, QrCode, ShoppingBag } from "lucide-react";
import { Modal, StatusBadge } from "@/components/ui/primitives";
import { formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";
import type { ProductCardData } from "./ProductCard";

export function QuickViewModal({
  product,
  open,
  onClose,
}: {
  product: ProductCardData | null;
  open: boolean;
  onClose: () => void;
}) {
  const { bumpCartCount, setCartCountDirect, toast } = useApp();
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const maxStock = product.trackInventory ? Math.max(1, product.stock) : 50;

  const handleAdd = async () => {
    if (!product.inStock || adding) return;
    setAdding(true);
    setAdded(true);
    bumpCartCount(qty);
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity: qty }),
      });
      const data = await res.json();
      if (!res.ok) {
        bumpCartCount(-qty);
        setAdded(false);
        toast(data.error || "Không thể thêm vào giỏ hàng.", "error");
        return;
      }
      if (typeof data.itemCount === "number") {
        setCartCountDirect(data.itemCount);
      }
      toast(`Đã thêm ${qty} × "${product.name}" vào giỏ hàng`, "success");
      window.setTimeout(() => {
        setAdded(false);
        onClose();
      }, 600);
    } finally {
      setAdding(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Xem nhanh món bánh">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
        <div className="sm:col-span-5 aspect-square overflow-hidden rounded-2xl bg-[#FDF2F4] border border-[var(--border-subtle)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.primaryImage?.url || product.primaryImage?.thumbUrl || "/brand/logo.png"}
            alt={product.primaryImage?.altText || product.name}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="sm:col-span-7 space-y-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge label={product.category.name} />
            <StatusBadge
              label={product.inStock ? `Còn ${product.stock} phần` : "Tạm hết hàng"}
              tone={product.inStock ? "success" : "danger"}
            />
          </div>

          <h3 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)] leading-snug">
            {product.name}
          </h3>

          <p className="text-xl font-extrabold text-[#10083F] dark:text-[#F8C9D0] tabular-nums">
            {formatVnd(product.priceVnd)}
          </p>

          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            {product.description || "Bánh nhà làm tươi mới mỗi ngày từ nguyên liệu chọn lọc tại Bếp Bánh Cô Tiên."}
          </p>

          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <QrCode className="h-3.5 w-3.5 text-[#5C6621]" />
            <span>Thanh toán chuyển khoản mã QR (VietQR)</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-page)]">
              <button
                type="button"
                aria-label="Giảm số lượng"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-l-full hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-8 text-center text-sm font-extrabold tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Tăng số lượng"
                onClick={() => setQty((q) => Math.min(maxStock, q + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-r-full hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={!product.inStock || adding}
              onClick={handleAdd}
              className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 rounded-full px-5 text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                added
                  ? "bg-[#119C72] text-white"
                  : "bg-[#10083F] text-white hover:bg-[#1D125E] dark:bg-[#F6DDE0] dark:text-[#10083F]"
              }`}
            >
              {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
              {added
                ? "Đã thêm vào giỏ"
                : product.inStock
                  ? `Thêm · ${formatVnd(product.priceVnd * qty)}`
                  : "Hết hàng"}
            </button>
          </div>

          <Link
            href={`/menu/${product.slug}`}
            onClick={onClose}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#10083F] dark:text-[#F8C9D0] hover:underline"
          >
            <Eye className="h-3.5 w-3.5" /> Xem trang chi tiết món bánh <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </Modal>
  );
}
