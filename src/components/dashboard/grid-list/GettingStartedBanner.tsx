"use client";

import React from "react";

interface GettingStartedBannerProps {
  title: string;
  bullets: string[];
  onDismiss: () => void;
}

export function GettingStartedBanner({
  title,
  bullets,
  onDismiss,
}: GettingStartedBannerProps) {
  return (
    <section
      aria-labelledby="gl-banner-heading"
      className="relative flex flex-wrap sm:flex-nowrap items-start rounded-[8px] border border-[var(--gl-accent-border)] bg-[var(--gl-accent-soft)] min-h-[162px] px-4 py-5 sm:pt-[26px] sm:pr-[18px] sm:pb-[22px] sm:pl-[32px]"
    >
      {/* 4-plate floating micro-chart illustration matching Grid List #41 */}
      <div className="relative shrink-0 w-[112px] h-[110px] mt-[1px]" aria-hidden="true">
        <span className="absolute left-[29px] top-0 w-[40px] h-[45px] rounded-[8px] border-[1.6px] border-[var(--gl-ink)] bg-[var(--gl-surface)] flex items-center justify-center">
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--gl-mark-2)"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M20 12a8 8 0 1 1-4.2-7" />
          </svg>
        </span>

        <span className="absolute left-[68px] top-[35px] w-[43px] h-[45px] rounded-[8px] border-[1.6px] border-[var(--gl-ink)] bg-[var(--gl-surface)] flex items-center justify-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="var(--gl-brass)">
            <rect x="4" y="12" width="3" height="8" rx="1" />
            <rect x="9" y="7" width="3" height="13" rx="1" />
            <rect x="14" y="10" width="3" height="10" rx="1" />
            <rect x="19" y="4" width="3" height="16" rx="1" />
          </svg>
        </span>

        <span className="absolute left-0 top-[51px] w-[54px] h-[52px] rounded-[8px] border-[1.6px] border-[var(--gl-ink)] bg-[var(--gl-surface)] flex items-center justify-center">
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            stroke="var(--gl-ink)"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 15h4l2.6-7.4 4 12.6 2.8-8.6L18.8 15H25" />
          </svg>
        </span>

        <span className="absolute left-[60px] top-[87px] w-[25px] h-[23px] rounded-[6px] border-[1.4px] border-[var(--gl-ink)] bg-[var(--gl-surface)] flex items-center justify-center">
          <svg
            width="13"
            height="13"
            viewBox="0 0 20 20"
            fill="none"
            stroke="var(--gl-seagreen)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3.4 13.2 8 8.2l3 2.8 5.6-5.4" />
          </svg>
        </span>
      </div>

      {/* Text column */}
      <div className="flex-1 min-w-0 basis-full sm:basis-auto mt-4 sm:mt-0 sm:pl-[30px]">
        <h2
          id="gl-banner-heading"
          className="text-[17px] font-bold tracking-[-0.008em] leading-[1.3] text-[var(--gl-accent-deep)]"
        >
          {title}
        </h2>
        <div className="mt-[10px] border-t border-[var(--gl-accent-rule)]" role="presentation" />
        <ul className="mt-[12px] pl-[12px] space-y-1.5">
          {bullets.map((line) => (
            <li
              key={line}
              className="flex items-start gap-[11px] text-[13.5px] leading-[1.35] text-[var(--gl-ink-2)]"
            >
              <span
                className="block shrink-0 w-1 h-1 mt-[7px] rounded-full bg-[var(--gl-ink-2)]"
                aria-hidden="true"
              />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Close button */}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Đóng thông báo hướng dẫn"
        className="gl-focus absolute top-3.5 right-3.5 sm:static sm:ml-4 sm:-mt-1.5 shrink-0 flex items-center justify-center w-[26px] h-[26px] rounded-[6px] text-[var(--gl-ink)] hover:bg-[rgba(31,70,103,0.09)] transition-all duration-300 hover:rotate-90 cursor-pointer"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4.6 4.6l10.8 10.8M15.4 4.6 4.6 15.4" />
        </svg>
      </button>
    </section>
  );
}
