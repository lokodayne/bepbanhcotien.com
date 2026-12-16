/* Lucian UX/UI Prompt #416 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#416 */
"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import "./u416.css";

export interface JellyTabOption {
  id: string;
  label: string;
}

interface JellyTabsProps {
  options: JellyTabOption[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}

export function JellyTabs({
  options,
  value,
  onChange,
  ariaLabel = "Lọc danh mục sản phẩm",
}: JellyTabsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [thumb, setThumb] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const idx = options.findIndex((o) => o.id === value);
    const btn = btnRefs.current[idx];
    if (!btn) return;
    setThumb({
      left: btn.offsetLeft,
      width: btn.offsetWidth,
      ready: true,
    });
  }, [options, value]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % options.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + options.length) % options.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = options.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      onChange(options[nextIdx].id);
      btnRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div ref={containerRef} className="u416" role="tablist" aria-label={ariaLabel}>
      {thumb.ready && (
        <span
          className="u416-thumb"
          aria-hidden="true"
          style={{
            width: `${thumb.width}px`,
            transform: `translate3d(${thumb.left}px, 0, 0)`,
          }}
        />
      )}
      {options.map((opt, idx) => {
        const selected = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className="u416-tab"
            onClick={() => onChange(opt.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
