"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FileImage, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ProductCard, ProductCardData } from "@/components/ui/ProductCard";
import { EmptyState, Input, Modal, Select, Skeleton } from "@/components/ui/primitives";

function MenuContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") || "all";
  const reduced = useReducedMotion();

  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; slug: string; name: string }>>([]);
  const [category, setCategory] = useState(initialCat);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("default");
  const [loading, setLoading] = useState(true);
  const [menuModalOpen, setMenuModalOpen] = useState(false);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category && category !== "all") params.set("category", category);
    if (q.trim()) params.set("q", q.trim());
    if (sort !== "default") params.set("sort", sort);

    fetch(`/api/products?${params.toString()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setProducts(d.products || []))
      .finally(() => setLoading(false));
  }, [category, q, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 pb-24 space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)]">
            Thực đơn 14 món bánh
          </h1>
          <p className="text-[15.5px] text-[var(--text-secondary)]">
            Chọn nhóm bánh, tìm theo tên món hoặc sắp xếp theo giá để đặt nhanh.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMenuModalOpen(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] px-4.5 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <FileImage className="h-4 w-4 text-[#9C3B55]" />
          Xem bảng thực đơn giấy
        </button>
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Nhóm bánh">
          {[
            { slug: "all", name: "Tất cả" },
            ...categories.map((c) => ({ slug: c.slug, name: c.name })),
          ].map((c) => {
            const active = category === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(c.slug)}
                className={`relative min-h-[44px] rounded-full px-4.5 py-2 text-[14.5px] font-bold transition-colors cursor-pointer ${
                  active
                    ? "text-white dark:text-[#10083F]"
                    : "bg-[var(--surface-card)] border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                }`}
              >
                {active ? (
                  reduced ? (
                    <span className="absolute inset-0 rounded-full bg-[#10083F] dark:bg-[#F6DDE0]" aria-hidden="true" />
                  ) : (
                    <motion.span
                      layoutId="menu-cat-pill"
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#10083F] dark:bg-[#F6DDE0]"
                      aria-hidden="true"
                    />
                  )
                ) : null}
                <span className="relative z-10">{c.name}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative min-w-[220px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm tên bánh..."
              className="pl-10"
              aria-label="Tìm kiếm sản phẩm"
            />
          </div>
          <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sắp xếp giá">
            <option value="default">Sắp xếp mặc định</option>
            <option value="price_asc">Giá thấp đến cao</option>
            <option value="price_desc">Giá cao đến thấp</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-80 w-full" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title="Không tìm thấy món phù hợp"
          description="Thử từ khóa khác hoặc chuyển về mục Tất cả."
          action={
            <button
              type="button"
              onClick={() => {
                setCategory("all");
                setQ("");
                setSort("default");
              }}
              className="inline-flex min-h-[44px] items-center rounded-full bg-[#10083F] px-6 text-sm font-bold text-white cursor-pointer"
            >
              Xem lại tất cả món
            </button>
          }
        />
      ) : (
        <div
          key={`${category}-${sort}`}
          className="animate-fade-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <Modal
        open={menuModalOpen}
        onClose={() => setMenuModalOpen(false)}
        title="Bảng thực đơn gốc Bếp Bánh Cô Tiên"
        centerTitle
      >
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#FFF9F5]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/special-menu.webp"
            alt="Bảng thực đơn chính thức Bếp Bánh Cô Tiên"
            className="w-full h-auto object-contain max-h-[70vh] mx-auto"
          />
        </div>
      </Modal>
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-96 w-full" /></div>}>
      <MenuContent />
    </Suspense>
  );
}
