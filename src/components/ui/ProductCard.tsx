/* Lucian UX/UI Prompt #441 & #442 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#441 */
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Eye, ShoppingBag } from "lucide-react";
import { formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";
import { launchFlyToCart } from "@/components/ux/FlyToCart";
import { QuickViewModal } from "@/components/ui/QuickViewModal";
import "@/components/ux/u441_442.css";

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

const WISHLIST_STORAGE_KEY = "bbct_wishlist_ids";

export function ProductCard({ product }: { product: ProductCardData }) {
  const { bumpCartCount, setCartCountDirect, toast } = useApp();
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [wished, setWished] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (raw) {
        const list = JSON.parse(raw) as string[];
        if (Array.isArray(list) && list.includes(product.id)) {
          setWished(true);
        }
      }
    } catch {
      // ignore
    }
  }, [product.id]);

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !wished;
    setWished(next);
    try {
      const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      const current = raw ? (JSON.parse(raw) as string[]) : [];
      const set = new Set(Array.isArray(current) ? current : []);
      if (next) set.add(product.id);
      else set.delete(product.id);
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify([...set]));
    } catch {
      // ignore
    }
    if (next) {
      setBursting(false);
      window.requestAnimationFrame(() => setBursting(true));
      window.setTimeout(() => setBursting(false), 450);
      toast(`Đã lưu "${product.name}" vào yêu thích`, "info");
    }
  };

  const handleAdd = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock || adding) return;

    // 0ms Optimistic UI: animate & bump badge immediately without waiting for network
    setAdding(true);
    setJustAdded(true);
    bumpCartCount(1);
    launchFlyToCart(
      imgRef.current || e.currentTarget,
      product.primaryImage?.thumbUrl || product.primaryImage?.url || "/brand/logo.png"
    );
    const resetTimer = window.setTimeout(() => setJustAdded(false), 1100);

    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      const data = await res.json();
      if (!res.ok) {
        window.clearTimeout(resetTimer);
        setJustAdded(false);
        bumpCartCount(-1);
        toast(data.error || "Không thể thêm vào giỏ hàng.", "error");
        return;
      }
      if (typeof data.itemCount === "number") {
        setCartCountDirect(data.itemCount);
      }
    } catch {
      window.clearTimeout(resetTimer);
      setJustAdded(false);
      bumpCartCount(-1);
      toast("Mất kết nối. Vui lòng thử lại.", "error");
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <article className="interactive-card group flex flex-col overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--shadow-card)] hover:border-[#EABAC2]">
        {/* Clean Photo Frame */}
        <div className="relative aspect-[4/3.4] sm:aspect-square w-full overflow-hidden bg-[#FDF2F4] dark:bg-[#221B36]">
          <Link
            href={`/menu/${product.slug}`}
            className="block h-full w-full focus-visible:outline-2 focus-visible:outline-[#10083F]"
          >
            {product.primaryImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={imgRef}
                src={product.primaryImage.thumbUrl || product.primaryImage.url}
                alt={product.primaryImage.altText}
                className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#FDF2F4] dark:bg-[#221B36] p-6 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src="/brand/logo.png"
                  alt="Bếp Bánh Cô Tiên"
                  className="h-14 w-14 rounded-full object-contain opacity-90 mb-3 bg-white"
                />
                <span className="text-xs font-bold text-[var(--text-secondary)]">
                  {product.category.name}
                </span>
              </div>
            )}
          </Link>

          <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/95 dark:bg-[#1D1830]/92 px-3 py-1 text-xs font-bold text-[#10083F] dark:text-[#F8C9D0] border border-[#10083F]/10 shadow-2xs">
            {product.category.name}
          </span>

          {/* #441 Wishlist Heart with Burst Particles */}
          <button
            type="button"
            className={`u441-wl absolute right-3 top-3 ${bursting ? "is-burst" : ""}`}
            aria-pressed={wished}
            aria-label={wished ? `Bỏ yêu thích ${product.name}` : `Yêu thích ${product.name}`}
            onClick={handleWishlist}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />
            </svg>
            <i aria-hidden="true" />
            <b style={{ "--a": "0deg" } as React.CSSProperties} />
            <b style={{ "--a": "60deg", "--c": "var(--ux-warn)" } as React.CSSProperties} />
            <b style={{ "--a": "120deg" } as React.CSSProperties} />
            <b style={{ "--a": "180deg", "--c": "var(--ux-warn)" } as React.CSSProperties} />
            <b style={{ "--a": "240deg" } as React.CSSProperties} />
            <b style={{ "--a": "300deg", "--c": "var(--ux-warn)" } as React.CSSProperties} />
          </button>

          {/* Subtle Quick-View Trigger */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setQuickViewOpen(true);
            }}
            aria-label={`Xem nhanh ${product.name}`}
            className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-white/92 dark:bg-[#1D1830]/90 px-2.5 py-1 text-[11.5px] font-bold text-[#10083F] dark:text-[#F8C9D0] shadow-xs sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 transition-all duration-200 cursor-pointer hover:bg-white"
          >
            <Eye className="h-3.5 w-3.5" /> Xem nhanh
          </button>

          {!product.inStock ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/80 backdrop-blur-[1px]">
              <span className="rounded-full border border-[#10083F]/20 bg-white px-4 py-1.5 text-sm font-bold text-[#10083F]">
                Tạm hết hàng
              </span>
            </div>
          ) : null}
        </div>

        {/* Info Block + #441 Morphing Add Button */}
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
            className={`u441-add w-full min-h-[44px] ${justAdded ? "is-ok" : ""}`}
          >
            <span>
              {adding ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <>
                  <ShoppingBag className="h-4 w-4" />
                  {product.inStock ? "Thêm vào giỏ" : "Hết hàng"}
                </>
              )}
            </span>
            <span aria-hidden={!justAdded}>
              <Check className="h-4 w-4" /> Đã thêm
            </span>
          </button>
        </div>
      </article>

      <QuickViewModal
        product={product}
        open={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
      />
    </>
  );
}
