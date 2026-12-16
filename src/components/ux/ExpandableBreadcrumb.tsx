/* Lucian UX/UI Prompt #415 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#415 */
"use client";

import React, { useState } from "react";
import Link from "next/link";
import "./u415.css";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface ExpandableBreadcrumbProps {
  items: BreadcrumbItem[];
  collapseMiddle?: boolean;
}

export function ExpandableBreadcrumb({
  items,
  collapseMiddle = true,
}: ExpandableBreadcrumbProps) {
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0) return null;

  const shouldCollapse = collapseMiddle && items.length >= 3 && !expanded;
  const first = items[0];
  const middle = items.slice(1, -1);
  const last = items[items.length - 1];

  return (
    <nav className="u415" aria-label="Đường dẫn trang">
      <ol className="u415-list">
        <li className="u415-li">
          {first.href ? (
            <Link href={first.href} className="u415-a">
              {first.label}
            </Link>
          ) : (
            <span className="u415-cur">{first.label}</span>
          )}
        </li>

        {items.length > 1 && (
          <>
            {shouldCollapse ? (
              <li className="u415-li">
                <span className="u415-sep" aria-hidden="true">
                  /
                </span>
                <button
                  type="button"
                  className="u415-dots"
                  aria-expanded={false}
                  aria-label="Mở rộng đường dẫn trung gian"
                  onClick={() => setExpanded(true)}
                >
                  …
                </button>
              </li>
            ) : (
              middle.map((item, idx) => (
                <li key={`${item.label}-${idx}`} className="u415-li u415-mid">
                  <span className="u415-sep" aria-hidden="true">
                    /
                  </span>
                  {item.href ? (
                    <Link href={item.href} className="u415-a">
                      {item.label}
                    </Link>
                  ) : (
                    <span className="u415-a">{item.label}</span>
                  )}
                </li>
              ))
            )}

            <li className="u415-li">
              <span className="u415-sep" aria-hidden="true">
                /
              </span>
              <span className="u415-cur" aria-current="page">
                {last.label}
              </span>
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}
