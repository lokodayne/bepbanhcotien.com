"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, ShoppingBag } from "lucide-react";
import { formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  priceVnd: number;
  description: string | null;
  imageStatus: string;
  category: { id: string; slug: string; name: string };
  stock: number;
  trackInventory: boolean;
  inStock: boolean;
  primaryImage: {
    url: string;
    webpUrl: string | null;
    avifUrl: string | null;
    thumbUrl: string | null;
    altText: string;
  } | null;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { refreshCart, toast } = useApp();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock) return;
    setAdding(true);
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "Không thể thêm vào giỏ hàng.", "error");
        return;
      }
      await refreshCart();
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1200);
      toast(`Đã thêm "${product.name}" vào giỏ hàng`, "success");
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="interactive-card group flex flex-col overflow-hidden rounded-[20px] border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--shadow-card)] hover:border-[#EABAC2]">
      {/* Clean Photo Frame */}
      <Link
        href={`/menu/${product.slug}`}
        className="relative aspect-[4/3.4] sm:aspect-square w-full overflow-hidden bg-[#FDF2F4] dark:bg-[#221B36] focus-visible:outline-2 focus-visible:outline-[#10083F]"
      >
        {product.primaryImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.primaryImage.thumbUrl || product.primaryImage.url}
            alt={product.primaryImage.altText}
            className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#FDF2F4] dark:bg-[#221B36] p-6 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/logo.png"
              alt="Bếp Bánh Cô Tiên"
              className="h-14 w-14 rounded-full object-contain opacity-90 mb-3 bg-white"
            />
            <span className="text-xs font-bold text-[var(--text-secondary)]">
              {product.category.name}
            </span>
          </div>
        )}

        <span className="absolute left-3 top-3 rounded-full bg-white/95 dark:bg-[#1D1830]/92 px-3 py-1 text-xs font-bold text-[#10083F] dark:text-[#F8C9D0] border border-[#10083F]/10 shadow-2xs">
          {product.category.name}
        </span>

        {!product.inStock ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-[1px]">
            <span className="rounded-full border border-[#10083F]/20 bg-white px-4 py-1.5 text-sm font-bold text-[#10083F]">
              Tạm hết hàng
            </span>
          </div>
        ) : null}
      </Link>

      {/* One Clear Info Block + One Unmistakable Primary Action */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 gap-4">
        <div className="space-y-1">
          <Link
            href={`/menu/${product.slug}`}
            className="block rounded-sm focus-visible:outline-2 focus-visible:outline-[#10083F]"
          >
            <h3 className="font-display text-[17.5px] font-bold text-[var(--text-primary)] leading-snug line-clamp-2 group-hover:text-[#1D125E] dark:group-hover:text-[#F8C9D0] transition-colors">
              {product.name}
            </h3>
          </Link>
          {product.description ? (
            <p className="text-[13.5px] text-[var(--text-muted)] line-clamp-1">
              {product.description}
            </p>
          ) : null}
          <p className="pt-1 text-[17.5px] font-extrabold text-[#10083F] dark:text-[#F8C9D0] tabular-nums">
            {formatVnd(product.priceVnd)}
          </p>
        </div>

        <button
          type="button"
          disabled={!product.inStock || adding}
          onClick={handleAdd}
          className={`w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 text-[14.5px] font-bold active:scale-[0.98] transition-[transform,background-color] duration-150 disabled:opacity-45 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F] ${
            justAdded
              ? "bg-[#4D571B] text-white"
              : "bg-[#10083F] text-white hover:bg-[#1D125E] dark:bg-[#F6DDE0] dark:text-[#10083F]"
          }`}
        >
          {adding ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          ) : justAdded ? (
            <>
              <Check className="h-4 w-4" /> Đã thêm
            </>
          ) : (
            <>
              <ShoppingBag className="h-4 w-4" />
              {product.inStock ? "Thêm vào giỏ" : "Hết hàng"}
            </>
          )}
        </button>
      </div>
    </article>
  );
}
