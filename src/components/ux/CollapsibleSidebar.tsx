/* Lucian UX/UI Prompt #417 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#417 */
"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, type LucideIcon } from "lucide-react";
import "./u417.css";

export interface SidebarNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

interface CollapsibleSidebarProps {
  items: SidebarNavItem[];
  pathname: string;
  header?: React.ReactNode;
  collapsedHeader?: React.ReactNode;
}

export function CollapsibleSidebar({
  items,
  pathname,
  header,
  collapsedHeader,
}: CollapsibleSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const [pill, setPill] = useState<{ top: number; height: number; visible: boolean }>({
    top: 0,
    height: 42,
    visible: false,
  });

  const activeIdx = items.findIndex((item) =>
    item.exact
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  useLayoutEffect(() => {
    const el = activeIdx >= 0 ? linkRefs.current[activeIdx] : null;
    if (!el) {
      setPill((p) => ({ ...p, visible: false }));
      return;
    }
    setPill({
      top: el.offsetTop,
      height: el.offsetHeight,
      visible: true,
    });
  }, [activeIdx, collapsed]);

  return (
    <aside className={`u417 hidden lg:block ${collapsed ? "is-col" : ""}`}>
      <button
        type="button"
        className="u417-toggle"
        aria-label={collapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((c) => !c)}
      >
        <ChevronLeft />
      </button>

      <div className="mb-4 px-1">
        {collapsed ? collapsedHeader || header : header}
      </div>

      <nav className="u417-nav" aria-label="Điều hướng quản trị Bếp Bánh">
        {pill.visible && (
          <span
            className="u417-pill"
            aria-hidden="true"
            style={{
              height: `${pill.height}px`,
              transform: `translate3d(0, ${pill.top}px, 0)`,
            }}
          />
        )}

        {items.map((item, idx) => {
          const Icon = item.icon;
          const active = idx === activeIdx;
          return (
            <Link
              key={item.href}
              ref={(el) => {
                linkRefs.current[idx] = el;
              }}
              href={item.href}
              title={collapsed ? item.label : undefined}
              className={`u417-link ${active ? "is-act" : ""}`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="u417-lbl">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
