"use client";

/**
 * CoinTicker — số dư TiênCoins chạy lên theo smoothstep p*p*(3-2p)
 * (đường cong 60fps.design dùng cho mọi chuyển cảnh có "trọng lượng").
 * Chạy bằng requestAnimationFrame, không setInterval, nên bám đúng nhịp khung hình.
 */

import React, { useEffect, useRef, useState } from "react";
import "./motion60.css";

interface CoinTickerProps {
  value: number;
  durationMs?: number;
  className?: string;
}

const smoothstep = (p: number) => p * p * (3 - 2 * p);

export function CoinTicker({ value, durationMs = 900, className = "" }: CoinTickerProps) {
  const [display, setDisplay] = useState(value);
  const fromRef = useRef(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const from = fromRef.current;
    const delta = value - from;

    if (reduce || delta === 0) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }

    const started = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - started) / durationMs);
      setDisplay(Math.round(from + delta * smoothstep(p)));
      if (p < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        fromRef.current = value;
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      fromRef.current = value;
    };
  }, [value, durationMs]);

  return (
    <span className={`tabular-nums ${className}`}>{display.toLocaleString("vi-VN")}</span>
  );
}
