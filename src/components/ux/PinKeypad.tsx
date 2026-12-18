/* Lucian UX/UI Prompt #480 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#480 */
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import "./u480.css";

const DIALER_KEYS = [
  { digit: "1", letters: "" },
  { digit: "2", letters: "ABC" },
  { digit: "3", letters: "DEF" },
  { digit: "4", letters: "GHI" },
  { digit: "5", letters: "JKL" },
  { digit: "6", letters: "MNO" },
  { digit: "7", letters: "PQRS" },
  { digit: "8", letters: "TUV" },
  { digit: "9", letters: "WXYZ" },
] as const;

export type PinVerifyResult = {
  ok: boolean;
  error?: string;
  lockedUntil?: string | null;
  attemptsUsed?: number;
  maxAttempts?: number;
};

interface PinKeypadProps {
  mode: "setup" | "verify";
  title?: string;
  subtitle?: string;
  lockedUntil?: string | null;
  onCompleteSetup?: (pin: string) => void | Promise<void>;
  onVerifyPin?: (pin: string) => Promise<PinVerifyResult>;
  disabled?: boolean;
}

export function PinKeypad({
  mode,
  title,
  subtitle,
  lockedUntil: initialLockedUntil = null,
  onCompleteSetup,
  onVerifyPin,
  disabled = false,
}: PinKeypadProps) {
  const [val, setVal] = useState("");
  const [setupFirstPin, setSetupFirstPin] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "busy" | "err" | "ok">("idle");
  const [message, setMessage] = useState<string>("");
  const [liveText, setLiveText] = useState<string>("");
  const [lockedUntil, setLockedUntil] = useState<string | null>(initialLockedUntil);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setLockedUntil(initialLockedUntil);
  }, [initialLockedUntil]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const isLocked = Boolean(lockedUntil && new Date(lockedUntil).getTime() > Date.now());
  const remainMins =
    isLocked && lockedUntil
      ? Math.max(1, Math.ceil((new Date(lockedUntil).getTime() - Date.now()) / 60000))
      : 0;

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const handleComplete = useCallback(
    async (entered: string) => {
      if (mode === "setup") {
        if (!setupFirstPin) {
          setSetupFirstPin(entered);
          setVal("");
          setMessage("Nhập lại 6 chữ số mã PIN để xác nhận");
          setLiveText("Vui lòng nhập lại 6 chữ số mã PIN để xác nhận.");
          return;
        }
        if (entered !== setupFirstPin) {
          setStatus("err");
          setMessage("Mã PIN nhập lại không khớp. Vui lòng tạo lại từ đầu.");
          setLiveText("Mã PIN không khớp. Vui lòng nhập lại.");
          schedule(() => {
            setStatus("idle");
            setSetupFirstPin(null);
            setVal("");
            setMessage("");
          }, 850);
          return;
        }
        setStatus("ok");
        setMessage("Đã xác nhận mã PIN 6 số!");
        setLiveText("Đã xác nhận mã PIN 6 số.");
        if (onCompleteSetup) {
          await onCompleteSetup(entered);
        }
        return;
      }

      if (!onVerifyPin) return;
      setStatus("busy");
      setMessage("Đang xác thực mã PIN...");
      try {
        const res = await onVerifyPin(entered);
        if (res.ok) {
          setStatus("ok");
          setMessage("Xác thực mã PIN thành công!");
          setLiveText("Xác thực mã PIN thành công.");
        } else {
          setStatus("err");
          if (res.lockedUntil) {
            setLockedUntil(res.lockedUntil);
          }
          const errText =
            res.error ||
            (res.attemptsUsed
              ? `Mã PIN chưa đúng (${res.attemptsUsed}/${res.maxAttempts || 5})`
              : "Mã PIN không chính xác.");
          setMessage(errText);
          setLiveText(errText);
          schedule(() => {
            setStatus("idle");
            setVal("");
          }, 900);
        }
      } catch {
        setStatus("err");
        setMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
        schedule(() => {
          setStatus("idle");
          setVal("");
        }, 900);
      }
    },
    [mode, setupFirstPin, onCompleteSetup, onVerifyPin]
  );

  const pushDigit = useCallback(
    (d: string) => {
      if (disabled || isLocked || status === "busy" || status === "ok" || status === "err") return;
      if (val.length >= 6) return;
      const next = val + d;
      setVal(next);
      setLiveText(`Đã nhập ${next.length} trên 6 chữ số.`);
      if (next.length === 6) {
        void handleComplete(next);
      }
    },
    [disabled, isLocked, status, val, handleComplete]
  );

  const popDigit = useCallback(() => {
    if (disabled || isLocked || status === "busy" || status === "ok" || status === "err") return;
    if (!val.length) return;
    const next = val.slice(0, -1);
    setVal(next);
    setLiveText(`Đã xóa. Còn ${next.length} trên 6 chữ số.`);
  }, [disabled, isLocked, status, val]);

  const clearAll = useCallback(() => {
    if (disabled || isLocked || status === "busy" || status === "ok") return;
    setVal("");
    setLiveText("Đã xóa toàn bộ chữ số vừa nhập.");
  }, [disabled, isLocked, status]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key >= "0" && e.key <= "9") {
      e.preventDefault();
      setPressedKey(e.key);
      schedule(() => setPressedKey(null), 110);
      pushDigit(e.key);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      setPressedKey("back");
      schedule(() => setPressedKey(null), 110);
      popDigit();
    }
  };

  const defaultHeading =
    mode === "setup"
      ? setupFirstPin
        ? "Nhập lại mã PIN 6 số"
        : "Tạo mã PIN đặt hàng 6 số"
      : "Nhập mã PIN đặt hàng 6 số";

  const headingText = isLocked
    ? `Tạm khóa đặt hàng (${remainMins} phút nữa)`
    : message || title || defaultHeading;

  const isPadDisabled = disabled || isLocked || status === "busy" || status === "ok";

  return (
    <div
      className={`u480 ${status === "err" || isLocked ? "is-err" : ""} ${
        status === "ok" ? "is-ok" : ""
      }`}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="group"
      aria-label="Bàn phím nhập mã PIN 6 chữ số"
    >
      <div className="u480-hd">
        <span className="u480-t">{headingText}</span>
        <div
          className="u480-dots"
          role="img"
          aria-label={`Đã nhập ${val.length} trên 6 chữ số`}
        >
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <i key={idx} className={`u480-d ${idx < val.length ? "is-on" : ""}`} />
          ))}
          <span className="u480-chk" aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <path d="M4.5 10.5 8.5 14.5 16 6.5" />
            </svg>
          </span>
        </div>
      </div>

      <div className="u480-pad">
        {DIALER_KEYS.map((item) => (
          <button
            key={item.digit}
            type="button"
            className={`u480-k ${pressedKey === item.digit ? "is-dn" : ""}`}
            disabled={isPadDisabled}
            aria-label={`Số ${item.digit}`}
            onClick={() => pushDigit(item.digit)}
          >
            <span className="u480-num">{item.digit}</span>
            {item.letters ? <span className="u480-sub">{item.letters}</span> : null}
          </button>
        ))}

        <button
          type="button"
          className="u480-k is-fn"
          disabled={isPadDisabled || val.length === 0}
          aria-label="Xóa hết"
          onClick={clearAll}
        >
          Xóa hết
        </button>

        <button
          type="button"
          className={`u480-k ${pressedKey === "0" ? "is-dn" : ""}`}
          disabled={isPadDisabled}
          aria-label="Số 0"
          onClick={() => pushDigit("0")}
        >
          <span className="u480-num">0</span>
          <span className="u480-sub">+</span>
        </button>

        <button
          type="button"
          className={`u480-k is-fn ${pressedKey === "back" ? "is-dn" : ""}`}
          disabled={isPadDisabled || val.length === 0}
          aria-label="Xóa một số"
          onClick={popDigit}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5-6 5-6Z" />
            <path d="M12.5 9.5 16.5 14.5M16.5 9.5 12.5 14.5" />
          </svg>
        </button>
      </div>

      {subtitle ? (
        <p className="u480-hint">{subtitle}</p>
      ) : (
        <p className="u480-hint">
          {mode === "setup"
            ? "Mã PIN 6 số dùng để xác nhận mỗi khi đặt bánh."
            : "Nhập đúng 6 chữ số mã PIN. Sai quá 5 lần sẽ tạm khóa đặt hàng 15 phút."}
        </p>
      )}

      <p className="u480-live" role="status">
        {liveText}
      </p>
    </div>
  );
}
