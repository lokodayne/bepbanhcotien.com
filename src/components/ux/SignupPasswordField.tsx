/* Lucian UX/UI Prompt #404 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#404 */
"use client";

import React, { useId, useMemo, useState } from "react";
import "./u404.css";

const STRENGTH_LABELS = ["", "Yếu", "Trung bình", "Mạnh", "Rất mạnh"] as const;

export function evaluatePasswordStrength(value: string) {
  const hasLen = value.length >= 8;
  const hasNum = /\d/.test(value);
  const hasSym = /[^A-Za-z0-9\s]/.test(value);
  const hasBonus = value.length >= 12 || (/[a-z]/.test(value) && /[A-Z]/.test(value));
  const level = value
    ? Math.max(1, Number(hasLen) + Number(hasNum) + Number(hasSym) + Number(hasBonus))
    : 0;
  return {
    hasLen,
    hasNum,
    hasSym,
    allValid: hasLen && hasNum && hasSym,
    level,
    label: STRENGTH_LABELS[level] || "",
  };
}

interface SignupPasswordFieldProps {
  value: string;
  onChange: (val: string) => void;
  label?: string;
  autoComplete?: string;
  required?: boolean;
}

export function SignupPasswordField({
  value,
  onChange,
  label = "Mật khẩu",
  autoComplete = "new-password",
  required = true,
}: SignupPasswordFieldProps) {
  const uid = useId();
  const [focused, setFocused] = useState(false);
  const [show, setShow] = useState(false);

  const stats = useMemo(() => evaluatePasswordStrength(value), [value]);
  const isUp = focused || value.length > 0;

  const rules = [
    { id: `${uid}-r0`, ok: stats.hasLen, text: "Từ 8 ký tự trở lên" },
    { id: `${uid}-r1`, ok: stats.hasNum, text: "Có ít nhất 1 chữ số" },
    { id: `${uid}-r2`, ok: stats.hasSym, text: "Có ít nhất 1 ký tự đặc biệt" },
  ];

  return (
    <div className="u404" data-lv={stats.level}>
      <div className={`u404-f ${focused ? "is-f" : ""} ${isUp ? "is-up" : ""}`}>
        <input
          id={uid}
          className="u404-in"
          type={show ? "text" : "password"}
          autoComplete={autoComplete}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-describedby={rules.map((r) => r.id).join(" ")}
        />
        <label htmlFor={uid}>{label}</label>
        <button
          type="button"
          className="u404-eye"
          aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
          aria-pressed={show}
          onClick={() => setShow((prev) => !prev)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <g className="lid">
              <path d="M2 10s3-5.2 8-5.2S18 10 18 10s-3 5.2-8 5.2S2 10 2 10z" />
              <circle cx="10" cy="10" r="2.4" />
            </g>
            <g className="lash">
              <path d="M3 10.4c2 2.4 4.4 3.4 7 3.4s5-1 7-3.4M6 13l-1 1.6M10 14v1.8M14 13l1 1.6" />
            </g>
          </svg>
        </button>
      </div>

      <div className="u404-st">
        <div
          className="u404-bars"
          role="meter"
          aria-label="Độ mạnh mật khẩu"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={stats.level}
          aria-valuetext={stats.label}
        >
          {[0, 1, 2, 3].map((idx) => (
            <i key={idx} className={idx < stats.level ? "is-on" : ""} />
          ))}
        </div>
        <em>{stats.label}</em>
      </div>

      <ul className="u404-rules">
        {rules.map((rule) => (
          <li key={rule.id} id={rule.id} className={rule.ok ? "is-ok" : ""}>
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <circle cx="9" cy="9" r="8" />
              <path d="M5.6 9.3l2.3 2.3 4.6-4.8" />
            </svg>
            <span>{rule.text}</span>
          </li>
        ))}
      </ul>

      <p className="u404-live" role="status">
        {stats.allValid ? "Mật khẩu đã đạt yêu cầu bảo mật." : ""}
      </p>
    </div>
  );
}

interface SignupWakeButtonProps {
  ready: boolean;
  loading?: boolean;
  done?: boolean;
  label: string;
  loadingLabel?: string;
  type?: "submit" | "button";
  onClick?: () => void;
}

export function SignupWakeButton({
  ready,
  loading = false,
  done = false,
  label,
  loadingLabel = "Đang xử lý...",
  type = "submit",
  onClick,
}: SignupWakeButtonProps) {
  const isAwake = ready && !loading;
  return (
    <div className="u404">
      <button
        type={type}
        className={`u404-go ${isAwake || done ? "is-awake" : ""} ${done ? "is-ok" : ""}`}
        aria-disabled={!isAwake || done}
        disabled={!isAwake && !done}
        onClick={onClick}
      >
        <span>{loading ? loadingLabel : label}</span>
        <svg viewBox="0 0 22 22" aria-hidden="true">
          <path d="M5.5 11.5l4 4L17 7.5" />
        </svg>
      </button>
    </div>
  );
}
