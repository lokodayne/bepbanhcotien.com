/* Lucian UX/UI Prompt #462 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#462 */
"use client";

import React, { useEffect, useRef, useState } from "react";
import "./u462.css";

interface SlideToConfirmProps {
  label: string;
  confirmedLabel?: string;
  disabled?: boolean;
  resetSignal?: number;
  onConfirm: () => void | Promise<void>;
}

export function SlideToConfirm({
  label,
  confirmedLabel = "Đã xác nhận",
  disabled = false,
  resetSignal = 0,
  onConfirm,
}: SlideToConfirmProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLButtonElement | null>(null);
  const dragState = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    maxX: number;
    curX: number;
  }>({ active: false, pointerId: null, startX: 0, maxX: 0, curX: 0 });

  const [offsetX, setOffsetX] = useState(0);
  const [ratio, setRatio] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [snappingBack, setSnappingBack] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [liveText, setLiveText] = useState("");

  useEffect(() => {
    if (resetSignal > 0) {
      setConfirmed(false);
      setOffsetX(0);
      setRatio(0);
      setSnappingBack(false);
    }
  }, [resetSignal]);

  const computeMaxX = () => {
    const tr = trackRef.current;
    const kn = knobRef.current;
    if (!tr || !kn) return 180;
    return Math.max(40, tr.clientWidth - kn.clientWidth - 10);
  };

  const triggerConfirm = () => {
    setConfirmed(true);
    setDragging(false);
    setSnappingBack(false);
    setLiveText(confirmedLabel);
    void onConfirm();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || confirmed) return;
    const maxX = computeMaxX();
    dragState.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      maxX,
      curX: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setSnappingBack(false);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = dragState.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    const dx = Math.max(0, Math.min(st.maxX, e.clientX - st.startX));
    st.curX = dx;
    setOffsetX(dx);
    setRatio(st.maxX > 0 ? dx / st.maxX : 0);
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = dragState.current;
    if (!st.active || st.pointerId !== e.pointerId) return;
    st.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDragging(false);
    if (st.maxX > 0 && st.curX / st.maxX >= 0.86) {
      setOffsetX(st.maxX);
      setRatio(1);
      triggerConfirm();
    } else {
      setSnappingBack(true);
      setOffsetX(0);
      setRatio(0);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || confirmed) return;
    if (e.key === "Enter" || e.key === " " || e.key === "End") {
      e.preventDefault();
      triggerConfirm();
    }
  };

  return (
    <div className="u462">
      <div
        ref={trackRef}
        className={`u462-tr ${dragging ? "is-drag" : ""} ${
          snappingBack ? "is-back" : ""
        } ${confirmed ? "is-ok" : ""} ${disabled ? "is-disabled" : ""}`}
      >
        <div
          className="u462-fill"
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, ratio))})` }}
        />
        <div className="u462-txt" style={{ opacity: Math.max(0, 1 - ratio * 1.4) }}>
          <span>{label}</span>
        </div>

        <button
          ref={knobRef}
          type="button"
          className="u462-knob"
          style={{ transform: `translate3d(${offsetX}px, 0, 0)` }}
          disabled={disabled || confirmed}
          aria-label={`${label} (nhấn Enter hoặc kéo sang phải để xác nhận)`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onKeyDown={onKeyDown}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>

        <div className="u462-done" aria-hidden={!confirmed}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4.5 10.5 8.5 14.5 16 6.5" />
          </svg>
          <span>{confirmedLabel}</span>
        </div>
      </div>
      <p className="u462-live" role="status">
        {liveText}
      </p>
    </div>
  );
}
