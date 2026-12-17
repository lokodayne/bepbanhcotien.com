/* Lucian UX/UI Prompt #445 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#445 */
"use client";

import React from "react";
import "./u445.css";
import { formatVnd } from "@/lib/utils";

export interface VoucherTicketData {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  discountType: "PERCENT" | "FREE_SHIPPING" | "FIXED_VND";
  discountValue: number;
  maxDiscountVnd?: number | null;
  minOrderVnd?: number;
  expiresAt: string;
  isActive?: boolean;
  isExpired?: boolean;
  isUsed?: boolean;
  ownerName?: string | null;
  usageText?: string | null;
}

interface VoucherTicketCardProps {
  voucher: VoucherTicketData;
  applied?: boolean;
  onSelect?: (voucher: VoucherTicketData) => void;
  actions?: React.ReactNode;
}

export function VoucherTicketCard({
  voucher,
  applied = false,
  onSelect,
  actions,
}: VoucherTicketCardProps) {
  const isShip = voucher.discountType === "FREE_SHIPPING";
  const isFixed = voucher.discountType === "FIXED_VND";
  const isMuted = Boolean(voucher.isExpired || voucher.isUsed || voucher.isActive === false);

  const bigValue = isShip
    ? "MIỄN"
    : isFixed
      ? `${Math.round(voucher.discountValue / 1000)}K`
      : `${voucher.discountValue}%`;

  const unitLabel = isShip ? "PHÍ GIAO" : "GIẢM GIÁ";

  const detailParts: string[] = [];
  if (voucher.maxDiscountVnd && voucher.discountType === "PERCENT") {
    detailParts.push(`Tối đa ${formatVnd(voucher.maxDiscountVnd)}`);
  }
  if (voucher.minOrderVnd && voucher.minOrderVnd > 0) {
    detailParts.push(`Đơn từ ${formatVnd(voucher.minOrderVnd)}`);
  }
  const expText = `HSD: ${new Date(voucher.expiresAt).toLocaleDateString("vi-VN")}`;
  detailParts.push(expText);

  const statusLabel = voucher.isUsed
    ? "Đã dùng"
    : voucher.isExpired
      ? "Hết hạn"
      : voucher.isActive === false
        ? "Tạm dừng"
        : null;

  const clickable = Boolean(onSelect && !isMuted);

  return (
    <div className="u445">
      <div
        className={`u445-tkt ${applied ? "is-applied" : ""} ${
          isMuted ? "is-muted" : ""
        } ${clickable ? "is-click" : ""}`}
        role={clickable ? "button" : undefined}
        tabIndex={clickable ? 0 : undefined}
        onClick={clickable ? () => onSelect?.(voucher) : undefined}
        onKeyDown={
          clickable
            ? (e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect?.(voucher);
                }
              }
            : undefined
        }
      >
        <div
          className={`u445-stub ${isShip ? "is-ship" : isFixed ? "is-fixed" : ""}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo.png"
            alt="Logo Bếp Bánh Cô Tiên"
            className="u445-logo"
          />
          <span className="u445-val">{bigValue}</span>
          <span className="u445-unit">{unitLabel}</span>
        </div>

        <div className="u445-body">
          {applied ? (
            <span className="u445-stamp">Đã áp dụng</span>
          ) : statusLabel ? (
            <span className="u445-badge-muted">{statusLabel}</span>
          ) : null}

          <p className="u445-title">{voucher.title}</p>
          <p className="u445-sub">{detailParts.join(" · ")}</p>

          <div className="u445-meta">
            <span className="u445-code">{voucher.code}</span>
            {voucher.ownerName ? (
              <span className="u445-owner">{voucher.ownerName}</span>
            ) : null}
            {voucher.usageText ? (
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                {voucher.usageText}
              </span>
            ) : null}
          </div>

          {actions ? <div className="mt-2 flex flex-wrap gap-2">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}

export function VoucherTicketSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="u445">
          <div className="u445-skel" aria-hidden="true">
            <div className="u445-skel-l" />
            <div className="u445-skel-r">
              <div className="u445-skel-bar w-3/4" />
              <div className="u445-skel-bar w-1/2" />
              <div className="u445-skel-bar w-1/3" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
