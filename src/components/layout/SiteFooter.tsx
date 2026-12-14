"use client";

import React from "react";
import Link from "next/link";
import { MessageSquare, Phone, QrCode, Smartphone } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[#FDF2F4] dark:bg-[#19142B] text-[var(--text-primary)] no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[var(--border-subtle)]">
          {/* Brand & Direct Phone / SMS */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo size="md" />
            <p className="text-[15px] text-[var(--text-secondary)] max-w-sm leading-relaxed">
              14 món bánh nướng, bánh kem và món mát lạnh nhà làm. Thanh toán chuyển khoản bằng mã QR ngân hàng (VietQR).
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href="tel:0989223122"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#10083F] px-5 text-sm font-bold text-white hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] dark:bg-[#F6DDE0] dark:text-[#10083F]"
              >
                <Phone className="h-4 w-4" />
                Gọi 0989 223122
              </a>
              <a
                href="sms:0989223122"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)] px-5 text-sm font-bold text-[var(--text-primary)] hover:bg-[#F6DDE0]/60 transition-colors"
              >
                <MessageSquare className="h-4 w-4" />
                Nhắn tin hỗ trợ
              </a>
            </div>
          </div>

          {/* Thực đơn */}
          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              Thực đơn
            </h3>
            <ul className="space-y-2 text-[15px] font-medium text-[var(--text-secondary)]">
              <li>
                <Link href="/menu" className="hover:text-[var(--text-primary)] hover:underline">
                  Tất cả 14 món
                </Link>
              </li>
              <li>
                <Link href="/menu?category=banh-nuong" className="hover:text-[var(--text-primary)] hover:underline">
                  Bánh Nướng (7)
                </Link>
              </li>
              <li>
                <Link href="/menu?category=banh-kem" className="hover:text-[var(--text-primary)] hover:underline">
                  Bánh Kem (3)
                </Link>
              </li>
              <li>
                <Link href="/menu?category=mat-lanh" className="hover:text-[var(--text-primary)] hover:underline">
                  Mát Lành (4)
                </Link>
              </li>
            </ul>
          </div>

          {/* Tài khoản */}
          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              Tài khoản
            </h3>
            <ul className="space-y-2 text-[15px] font-medium text-[var(--text-secondary)]">
              <li>
                <Link href="/dashboard" className="hover:text-[var(--text-primary)] hover:underline">
                  Trang tổng quan
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-[var(--text-primary)] hover:underline">
                  Đơn hàng của tôi
                </Link>
              </li>
              <li>
                <Link href="/vouchers" className="hover:text-[var(--text-primary)] hover:underline">
                  Mã giảm giá
                </Link>
              </li>
              <li>
                <Link href="/rewards" className="hover:text-[var(--text-primary)] hover:underline">
                  Điểm thưởng
                </Link>
              </li>
            </ul>
          </div>

          {/* Thông tin & Ứng dụng */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
              Tiện ích
            </h3>
            <Link
              href="/install"
              className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 hover:border-[var(--border-strong)] transition-colors"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F6DDE0] text-[#10083F]">
                <Smartphone className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">Cài ứng dụng về máy</div>
                <div className="text-xs text-[var(--text-muted)]">Điện thoại &amp; máy tính</div>
              </div>
            </Link>

            <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <QrCode className="h-4 w-4 text-[#4D571B] dark:text-[#D9E496] shrink-0" />
              <span>Thanh toán: Mã QR ngân hàng (VietQR)</span>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm font-medium text-[var(--text-secondary)]">
              <Link href="/about" className="hover:text-[var(--text-primary)] hover:underline">
                Giới thiệu
              </Link>
              <Link href="/policies" className="hover:text-[var(--text-primary)] hover:underline">
                Chính sách
              </Link>
              <Link href="/contact" className="hover:text-[var(--text-primary)] hover:underline">
                Liên hệ
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-[var(--text-muted)]">
          <span>© {year} Bếp Bánh Cô Tiên · Hương vị nhà làm</span>
          <span className="font-semibold text-[var(--text-secondary)]">Hỗ trợ / Zalo: 0989 223122</span>
        </div>
      </div>
    </footer>
  );
}
