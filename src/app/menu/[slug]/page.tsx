"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { Button, Card, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { ExpandableBreadcrumb } from "@/components/ux/ExpandableBreadcrumb";
import { launchFlyToCart } from "@/components/ux/FlyToCart";
import { formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  priceVnd: number;
  description: string | null;
  imageStatus: string;
  category: { slug: string; name: string };
  stock: number;
  trackInventory: boolean;
  inStock: boolean;
  images: Array<{ id: string; url: string; thumbUrl: string | null; altText: string }>;
}

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const { bumpCartCount, setCartCountDirect, toast } = useApp();
  const mainImgRef = useRef<HTMLImageElement | null>(null);
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [activeIdx, setActiveIdx] = useState(0);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetch(`/api/products/${params.slug}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setProduct(d?.product || null))
      .finally(() => setLoading(false));
  }, [params.slug]);

  const handleAdd = async () => {
    if (!product || adding) return;
    setAdding(true);
    bumpCartCount(qty);
    launchFlyToCart(
      mainImgRef.current,
      product.images[0]?.thumbUrl || product.images[0]?.url || "/brand/logo.png"
    );
    try {
      const res = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, quantity: qty }),
      });
      const data = await res.json();
      if (!res.ok) {
        bumpCartCount(-qty);
        toast(data.error || "Không thể thêm vào giỏ hàng.", "error");
        return;
      }
      if (typeof data.itemCount === "number") {
        setCartCountDirect(data.itemCount);
      }
      toast(`Đã thêm ${qty} × "${product.name}" vào giỏ hàng`, "success");
    } catch {
      bumpCartCount(-qty);
      toast("Mất kết nối. Vui lòng thử lại.", "error");
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="font-serif-heading text-3xl font-bold">Không tìm thấy sản phẩm</h1>
        <Link href="/menu" className="text-sm font-semibold underline">
          Quay lại thực đơn
        </Link>
      </div>
    );
  }

  const activeImage = product.images[activeIdx] || null;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-8">
      <ExpandableBreadcrumb
        items={[
          { label: "Trang chủ", href: "/" },
          { label: "Thực đơn", href: "/menu" },
          { label: product.category.name, href: `/menu?category=${product.category.slug}` },
          { label: product.name },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-6 space-y-3">
          <Card className="overflow-hidden aspect-[4/3]">
            {activeImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={mainImgRef}
                src={activeImage.url}
                alt={activeImage.altText}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#FAF3EE] dark:bg-[#221B36] p-8 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/brand/logo.png"
                  alt="Bếp Bánh Cô Tiên"
                  className="h-16 w-16 rounded-full object-contain bg-white mb-3"
                />
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#58506B]">
                  {product.category.name}
                </span>
                <span className="mt-1.5 text-xs text-[var(--text-muted)]">
                  Ảnh thực tế đang cập nhật
                </span>
              </div>
            )}
          </Card>
          {product.images.length > 1 ? (
            <div className="flex gap-2 overflow-x-auto">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 cursor-pointer ${
                    idx === activeIdx ? "border-[#10083F]" : "border-transparent opacity-70"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.thumbUrl || img.url} alt={img.altText} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2">
            <StatusBadge label={product.category.name} />
            <h1 className="font-serif-heading text-4xl font-bold text-[var(--text-primary)]">
              {product.name}
            </h1>
            <p className="text-2xl font-bold text-[#10083F] dark:text-[#F8C9D0] tabular-nums">
              {formatVnd(product.priceVnd)}
            </p>
          </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 text-[15px] text-[var(--text-secondary)]">
            {product.description ? (
              <p className="leading-relaxed whitespace-pre-line">{product.description}</p>
            ) : (
              <p className="text-[var(--text-muted)]">
                Bánh được làm thủ công mỗi ngày tại Bếp Bánh Cô Tiên.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <StatusBadge
              label={product.inStock ? `Còn hàng (${product.stock})` : "Tạm hết hàng"}
              tone={product.inStock ? "success" : "danger"}
            />
            <span className="text-sm text-[var(--text-muted)]">
              Thanh toán bằng mã QR ngân hàng (VietQR)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <div className="inline-flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-card)]">
              <button
                type="button"
                aria-label="Giảm số lượng"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="h-11 w-11 flex items-center justify-center hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Tăng số lượng"
                onClick={() => setQty((q) => Math.min(product.trackInventory ? product.stock : 50, q + 1))}
                className="h-11 w-11 flex items-center justify-center hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button size="lg" disabled={!product.inStock} loading={adding} onClick={handleAdd} className="flex-1 sm:flex-initial">
              <ShoppingBag className="h-4 w-4" />
              {product.inStock ? "Thêm vào giỏ hàng" : "Tạm hết hàng"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
