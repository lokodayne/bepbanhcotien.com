import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeCatalogTabs } from "@/components/home/HomeCatalogTabs";
import type { ProductCardData } from "@/components/ui/ProductCard";

interface CivicMenuSectionProps {
  categories: Array<{ id: string; slug: string; name: string }>;
  products: ProductCardData[];
}

export function CivicMenuSection({ categories, products }: CivicMenuSectionProps) {
  return (
    <section id="thuc-don" className="mx-auto max-w-7xl px-4 sm:px-6 scroll-mt-24 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
            Thực đơn 14 món bánh
          </h2>
          <p className="text-[15px] text-[var(--text-secondary)]">
            Chọn nhóm bánh hoặc gõ tên món để tìm nhanh, sau đó bấm Thêm vào giỏ.
          </p>
        </div>

        <Link
          href="/menu"
          className="group inline-flex items-center gap-1.5 text-sm font-bold text-[#10083F] dark:text-[#F8C9D0] hover:underline shrink-0"
        >
          <span>Mở trang thực đơn riêng &amp; lọc theo giá</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
      </div>

      <HomeCatalogTabs categories={categories} products={products} />
    </section>
  );
}
