"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { GridListCardItem } from "./types";

interface DashboardGridCardProps {
  item: GridListCardItem;
  starred: boolean;
  onToggleStar: (id: string) => void;
  onCopyLink: (href: string, title: string) => void;
  onRemoveCustom?: (id: string) => void;
}

function CardIconSvg({ icon }: { icon: GridListCardItem["icon"] }) {
  if (icon === "flag") {
    return (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6.4 21V3.4" />
        <path
          d="M6.4 4.4c3.6-1.7 7.2 1.7 10.8 0v7.8c-3.6 1.7-7.2-1.7-10.8 0V4.4Z"
          fill="currentColor"
          stroke="none"
        />
      </svg>
    );
  }

  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="4" y="3.6" width="6.4" height="16.8" rx="1.7" />
      <rect x="13.6" y="3.6" width="6.4" height="8.6" rx="1.7" />
      <rect x="13.6" y="14.4" width="6.4" height="6" rx="1.7" />
    </svg>
  );
}

export function DashboardGridCard({
  item,
  starred,
  onToggleStar,
  onCopyLink,
  onRemoveCustom,
}: DashboardGridCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <article className="gl-card relative flex flex-col min-h-[237px] pt-[28px] px-[24px] pb-[20px]">
      {/* Top-right Star + 3-dot Options */}
      <div className="absolute top-[23px] right-[22px] flex items-center gap-[12px] z-10">
        <button
          type="button"
          onClick={() => onToggleStar(item.id)}
          aria-pressed={starred}
          aria-label={starred ? `Bỏ gắn sao ${item.title}` : `Gắn sao ${item.title}`}
          className="gl-focus flex items-center justify-center w-[24px] h-[24px] rounded-[6px] transition-colors duration-200 hover:bg-[var(--gl-hover)] cursor-pointer"
          style={{ color: starred ? "var(--gl-brass)" : "var(--gl-ink)" }}
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 20 20"
            fill={starred ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="m10 2.6 2.3 4.7 5.2.8-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1L2.5 8.1l5.2-.8L10 2.6Z" />
          </svg>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={`Tùy chọn cho ${item.title}`}
            className="gl-focus flex items-center justify-center w-[24px] h-[24px] rounded-[6px] text-[var(--gl-ink-2)] hover:bg-[var(--gl-hover)] hover:text-[var(--gl-accent)] transition-colors duration-200 cursor-pointer"
          >
            <svg width="17" height="5" viewBox="0 0 20 6" aria-hidden="true">
              <circle cx="3" cy="3" r="1.7" fill="currentColor" />
              <circle cx="10" cy="3" r="1.7" fill="currentColor" />
              <circle cx="17" cy="3" r="1.7" fill="currentColor" />
            </svg>
          </button>

          {menuOpen ? (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-48 rounded-[8px] border border-[var(--gl-line-2)] bg-[var(--gl-surface)] py-1.5 shadow-lg z-30 text-[13.5px]"
            >
              <Link
                href={item.href}
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="block w-full px-3.5 py-2 text-left font-medium text-[var(--gl-ink)] hover:bg-[var(--gl-hover)]"
              >
                Mở bảng chi tiết
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleStar(item.id);
                  setMenuOpen(false);
                }}
                className="block w-full px-3.5 py-2 text-left font-medium text-[var(--gl-ink)] hover:bg-[var(--gl-hover)] cursor-pointer"
              >
                {starred ? "Bỏ ghim ưa thích" : "Ghim lên đầu"}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onCopyLink(item.href, item.title);
                  setMenuOpen(false);
                }}
                className="block w-full px-3.5 py-2 text-left font-medium text-[var(--gl-ink)] hover:bg-[var(--gl-hover)] cursor-pointer"
              >
                Sao chép liên kết
              </button>
              {item.isCustom && onRemoveCustom ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onRemoveCustom(item.id);
                    setMenuOpen(false);
                  }}
                  className="block w-full px-3.5 py-2 text-left font-medium text-[#A8455C] hover:bg-[var(--gl-hover)] cursor-pointer border-t border-[var(--gl-line)] mt-1 pt-2"
                >
                  Xóa lối tắt này
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Main clickable body */}
      <Link href={item.href} className="gl-focus flex flex-1 flex-col rounded-[6px] group">
        <span
          className="flex items-center justify-center w-[46px] h-[46px] rounded-full text-white shrink-0"
          style={{
            backgroundColor: item.tone === "rose" ? "var(--gl-mark-2)" : "var(--gl-mark-1)",
          }}
        >
          <CardIconSvg icon={item.icon} />
        </span>

        <h3 className="mt-[22px] text-[22px] font-semibold tracking-[-0.021em] leading-[1.24] text-[var(--gl-ink)] group-hover:text-[var(--gl-accent)] transition-colors duration-200">
          {item.title}
        </h3>

        {item.description ? (
          <p className="mt-[6px] text-[15px] leading-[1.45] text-[var(--gl-muted)] max-w-[32ch]">
            {item.description}
          </p>
        ) : null}

        <p className="mt-auto pt-[30px] text-[15px] text-[var(--gl-muted)] tabular-nums">
          {item.updatedLabel}
        </p>
      </Link>
    </article>
  );
}
