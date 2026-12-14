"use client";

import React from "react";

interface RadialGaugeProps {
  percent: number;
  readout: string;
  unit: string;
  label: string;
  color: string;
}

export function RadialGauge({ percent, readout, unit, label, color }: RadialGaugeProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 44;
  const circumference = 2 * Math.PI * r;
  const maxArc = circumference * 0.78;
  const dashOffset = circumference - (maxArc * clamped) / 100;

  return (
    <div className="flex flex-col items-center">
      <div className="neu-recessed rounded-full w-[120px] h-[120px] flex items-center justify-center relative">
        <svg width="104" height="104" viewBox="0 0 104 104" className="-rotate-90" aria-hidden="true">
          <circle
            cx="52"
            cy="52"
            r={r}
            fill="none"
            stroke="currentColor"
            className="text-[#DCD5CC] dark:text-[#2F2845]"
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={`${maxArc} ${circumference}`}
            transform="rotate(126 52 52)"
          />
          <circle
            cx="52"
            cy="52"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(126 52 52)"
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
          <span className="font-mono text-lg font-bold tabular-nums text-[#4A4239] dark:text-[#F8F4F7] leading-tight">
            {readout}
          </span>
          <span className="text-[10px] font-medium text-[#756A60] dark:text-[#A99FB8] mt-0.5">
            {unit}
          </span>
        </div>
      </div>
      <p className="font-semibold text-xs sm:text-sm text-[#5A5048] dark:text-[#D4CBD8] mt-3 text-center">
        {label}
      </p>
    </div>
  );
}
