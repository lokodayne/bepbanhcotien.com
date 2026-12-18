"use client";

/**
 * SuccessSeal — port của "Success Seal Check Shine" (60fps.design) sang web.
 * Con dấu bung theo lò xo tắt dần → tick vẽ nét → vệt sáng quét 31° → chữ hạ cánh.
 * Chỉ dùng transform/opacity nên giữ 60fps, và tự tắt khi người dùng bật giảm chuyển động.
 */

import React from "react";
import "./motion60.css";

interface SuccessSealProps {
  size?: number;
  tone?: "mint" | "gold" | "indigo";
  rings?: boolean;
  className?: string;
}

const TONES: Record<string, { from: string; to: string; ring: string }> = {
  mint: { from: "#119C72", to: "#3FCB9B", ring: "#119C72" },
  gold: { from: "#D97706", to: "#F7B955", ring: "#D97706" },
  indigo: { from: "#10083F", to: "#3A2A8C", ring: "#10083F" },
};

export function SuccessSeal({
  size = 66,
  tone = "mint",
  rings = true,
  className = "",
}: SuccessSealProps) {
  const palette = TONES[tone] ?? TONES.mint;
  const gradientId = React.useId();

  return (
    <span
      className={`relative inline-grid place-items-center ${className}`}
      style={{ width: size, height: size, color: palette.ring }}
      role="img"
      aria-label="Thành công"
    >
      {rings ? (
        <>
          <span className="m60-ring" />
          <span className="m60-ring" />
          <span className="m60-ring" />
        </>
      ) : null}

      <span
        className="m60-seal relative rounded-full"
        style={{ width: size, height: size }}
      >
        <svg
          viewBox="0 0 66 66"
          width={size}
          height={size}
          aria-hidden="true"
          style={{ display: "block" }}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.from} />
              <stop offset="100%" stopColor={palette.to} />
            </linearGradient>
          </defs>
          {/* Con dấu 10 cánh dựng bằng đường cong — gợi lại seal shape của bản gốc */}
          <path d={SEAL_PATH} fill={`url(#${gradientId})`} />
          <path
            className="m60-check"
            d="M19.8 34.3 L29 43.5 L46.2 22.4"
            fill="none"
            stroke="#ffffff"
            strokeWidth="6.5"
          />
        </svg>
        <span className="m60-shine rounded-full" aria-hidden="true" />
      </span>
    </span>
  );
}

/** Hình con dấu 10 cánh (20 điểm, bo cung) — tạo sẵn để tránh tính lại mỗi render. */
const SEAL_PATH = (() => {
  const cx = 33;
  const cy = 33;
  const points = 10;
  const outer = 32;
  const inner = 27.5;
  const seg: string[] = [];

  for (let i = 0; i < points; i += 1) {
    const aOuter = (i / points) * Math.PI * 2 - Math.PI / 2;
    const aNext = ((i + 1) / points) * Math.PI * 2 - Math.PI / 2;
    const aMid = (aOuter + aNext) / 2;

    const ox = cx + Math.cos(aOuter) * outer;
    const oy = cy + Math.sin(aOuter) * outer;
    const mx = cx + Math.cos(aMid) * inner;
    const my = cy + Math.sin(aMid) * inner;
    const nx = cx + Math.cos(aNext) * outer;
    const ny = cy + Math.sin(aNext) * outer;

    if (i === 0) seg.push(`M ${ox.toFixed(2)} ${oy.toFixed(2)}`);
    seg.push(`Q ${mx.toFixed(2)} ${my.toFixed(2)} ${nx.toFixed(2)} ${ny.toFixed(2)}`);
  }

  seg.push("Z");
  return seg.join(" ");
})();
