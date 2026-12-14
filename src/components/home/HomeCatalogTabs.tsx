"use client";

import React, { useMemo, useState } from "react";
import { FileImage, Search, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ProductCard, ProductCardData } from "@/components/ui/ProductCard";
import { EmptyState, Modal } from "@/components/ui/primitives";

export function HomeCatalogTabs({
  categories,
  products,
}: {
  categories: Array<{ id: string; slug: string; name: string }>;
  products: ProductCardData[];
}) {
  const [activeCat, setActiveCat] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [posterOpen, setPosterOpen] = useState(false);
  const reduced = useReducedMotion();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = activeCat === "all" || p.category.slug === activeCat;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [products, activeCat, query]);

  const tabs = [
    { slug: "all", label: "Tất cả", count: products.length },
    ...categories.map((cat) => ({
      slug: cat.slug,
      label: cat.name,
      count: products.filter((p) => p.category.slug === cat.slug).length,
    })),
  ];

  return (
    <div className="space-y-6">
      {/* Simple 1-Row Filter Bar: Category Pills + Instant Search + Printed Menu Modal */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <div
          role="tablist"
          aria-label="Chọn nhóm bánh"
          className="flex flex-wrap items-center gap-2"
        >
          {tabs.map((tab) => {
            const isActive = activeCat === tab.slug;
            return (
              <button
                key={tab.slug}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCat(tab.slug)}
                className={`relative min-h-[44px] rounded-full px-4.5 py-2 text-[14.5px] font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10083F] ${
                  isActive
                    ? "text-white dark:text-[#10083F]"
                    : "border border-[var(--border-strong)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[#FDF2F4]"
                }`}
              >
                {isActive ? (
                  reduced ? (
                    <span className="absolute inset-0 rounded-full bg-[#10083F] dark:bg-[#F6DDE0]" aria-hidden="true" />
                  ) : (
                    <motion.span
                      layoutId="home-catalog-active-pill"
                      transition={{ type: "spring", stiffness: 440, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-[#10083F] dark:bg-[#F6DDE0]"
                      aria-hidden="true"
                    />
                  )
                ) : null}
                <span className="relative z-10 tabular-nums">
                  {tab.label} ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên bánh..."
              aria-label="Tìm nhanh tên bánh"
              className="w-full min-h-[44px] rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] pl-10 pr-9 text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setPosterOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] px-4 text-[14px] font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer shrink-0"
          >
            <FileImage className="h-4 w-4 text-[#9C3B55]" />
            <span>Thực đơn giấy</span>
          </button>
        </div>
      </div>

      {/* Responsive 4-Column Product Grid with Calm Crossfade */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Không tìm thấy món bánh phù hợp"
          description="Bạn thử nhập tên khác hoặc bấm xem lại tất cả 14 món."
          action={
            <button
              type="button"
              onClick={() => {
                setActiveCat("all");
                setQuery("");
              }}
              className="inline-flex min-h-[44px] items-center rounded-full bg-[#10083F] px-6 text-sm font-bold text-white cursor-pointer"
            >
              Xem lại tất cả 14 món
            </button>
          }
        />
      ) : (
        <div
          key={`${activeCat}-${query.trim()}`}
          className="animate-fade-up grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {filtered.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <Modal
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        title="Bảng thực đơn gốc Bếp Bánh Cô Tiên"
        centerTitle
      >
        <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#FFF9F5]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/special-menu.webp"
            alt="Bảng thực đơn giấy Bếp Bánh Cô Tiên"
            className="w-full h-auto object-contain max-h-[72vh] mx-auto"
          />
        </div>
      </Modal>
    </div>
  );
}
