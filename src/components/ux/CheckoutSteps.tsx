/* Lucian UX/UI Prompt #444 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#444 */
"use client";

import React from "react";
import "./u444.css";

const STEPS = [
  { id: 0, label: "Giỏ hàng" },
  { id: 1, label: "Giao hàng" },
  { id: 2, label: "Thanh toán VietQR" },
  { id: 3, label: "Hoàn tất" },
] as const;

interface CheckoutStepsProps {
  currentStep: 0 | 1 | 2 | 3;
  onSelectStep?: (step: number) => void;
}

export function CheckoutSteps({ currentStep, onSelectStep }: CheckoutStepsProps) {
  return (
    <nav className="u444" aria-label="Tiến trình đặt hàng">
      <ol className="u444-list">
        {STEPS.map((step, idx) => {
          const isDone = idx < currentStep;
          const isCur = idx === currentStep;
          const canClick = Boolean(onSelectStep && idx < currentStep);
          return (
            <li
              key={step.id}
              className={`u444-step ${isDone ? "is-done" : ""} ${isCur ? "is-cur" : ""}`}
              aria-current={isCur ? "step" : undefined}
            >
              <button
                type="button"
                className={`u444-node ${canClick ? "is-click" : ""}`}
                disabled={!canClick}
                aria-label={`Bước ${idx + 1}: ${step.label}`}
                onClick={() => canClick && onSelectStep?.(idx)}
              >
                {isDone ? (
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M4.5 10.5 8.5 14.5 16 6.5" />
                  </svg>
                ) : (
                  <span>{idx + 1}</span>
                )}
              </button>
              <span className="u444-lbl">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
