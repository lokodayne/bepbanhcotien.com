"use client";

/**
 * GiftBoxReveal — màn mở quà điểm danh.
 * Ngày 1–6: con dấu Success Seal + số xu chạy lên.
 * Ngày 7: hộp quà lắc 2 nhịp → bung + 18 hạt xu bắn ra → con dấu → đếm xu.
 * Toàn bộ chuyển động nằm trên transform/opacity; tự tắt khi giảm chuyển động.
 */

import React, { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { SuccessSeal } from "./SuccessSeal";
import { CoinTicker } from "./CoinTicker";
import "./motion60.css";

export interface GiftRevealData {
  day: number;
  baseCoins: number;
  giftCoins: number;
  totalAdded: number;
  balancePoints?: number;
}

interface GiftBoxRevealProps {
  data: GiftRevealData | null;
  onClose: () => void;
}

const PARTICLE_COLORS = ["#D97706", "#F7B955", "#A2AD55", "#119C72", "#F6DDE0"];

const PARTICLES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const radius = 72 + (i % 4) * 16;
  return {
    x: Math.round(Math.cos(angle) * radius),
    y: Math.round(Math.sin(angle) * radius),
    delay: (i % 6) * 35,
    color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
  };
});

export function GiftBoxReveal({ data, onClose }: GiftBoxRevealProps) {
  const isDay7 = data?.day === 7;
  const [phase, setPhase] = useState<"shake" | "open">(isDay7 ? "shake" : "open");

  useEffect(() => {
    if (!data) return;
    if (data.day !== 7) {
      setPhase("open");
      return;
    }
    setPhase("shake");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(() => setPhase("open"), reduce ? 0 : 1120);
    return () => window.clearTimeout(t);
  }, [data]);

  useEffect(() => {
    if (!data) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data, onClose]);

  if (!data) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[rgba(16,8,63,0.46)] px-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Kết quả điểm danh TiênCoins"
      onClick={onClose}
    >
      <div
        className="m60-toast-morph relative w-full max-w-sm overflow-hidden rounded-[26px] border border-[var(--border-subtle)] bg-[var(--surface-card)] p-7 text-center shadow-[var(--shadow-modal)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative mx-auto grid h-[108px] w-[108px] place-items-center">
          {phase === "shake" ? (
            <span className="m60-gift-shake text-amber-500">
              <Gift className="h-[72px] w-[72px]" strokeWidth={1.6} />
            </span>
          ) : (
            <>
              {isDay7
                ? PARTICLES.map((p, i) => (
                    <span
                      key={i}
                      className="m60-particle"
                      style={
                        {
                          background: p.color,
                          "--m60-x": `${p.x}px`,
                          "--m60-y": `${p.y}px`,
                          "--m60-delay": `${p.delay}ms`,
                        } as React.CSSProperties
                      }
                    />
                  ))
                : null}
              <SuccessSeal size={84} tone={isDay7 ? "gold" : "mint"} />
            </>
          )}
        </div>

        <div className="m60-arrive mt-5 space-y-2">
          <h3 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)]">
            {isDay7 ? "Mở được hộp quà Ngày 7!" : `Điểm danh Ngày ${data.day} thành công`}
          </h3>

          <p className="text-[32px] font-extrabold leading-none text-[#D97706]">
            +<CoinTicker value={data.totalAdded} /> <span className="text-base font-bold">xu</span>
          </p>

          {isDay7 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Gồm <strong>{data.baseCoins} xu</strong> điểm danh và{" "}
              <strong>{data.giftCoins.toLocaleString("vi-VN")} xu</strong> trong hộp quà bí ẩn
              (300–1.500 xu).
            </p>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              Giữ chuỗi điểm danh tới Ngày 7 để nhận 500 xu kèm hộp quà 300–1.500 xu.
            </p>
          )}

          {typeof data.balancePoints === "number" ? (
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Số dư ví: <CoinTicker value={data.balancePoints} /> xu · 1 xu = 1đ
            </p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="m60-press-sm m60-arrive mt-6 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-full bg-[#10083F] px-6 text-sm font-bold text-white hover:bg-[#1D125E] dark:bg-[#F6DDE0] dark:text-[#10083F]"
        >
          Tuyệt vời!
        </button>
      </div>
    </div>
  );
}
