/* Lucian UX/UI Prompt #480 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#480 */
"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import "./u480.css";

function shuffleDigits(prev?: number[]): number[] {
  const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  if (prev && arr.every((n, i) => n === prev[i])) {
    const tmp = arr[0];
    arr[0] = arr[1];
    arr[1] = tmp;
  }
  return arr;
}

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
  const [digits, setDigits] = useState<number[]>(() => [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
  const [val, setVal] = useState("");
  const [setupFirstPin, setSetupFirstPin] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "busy" | "err" | "ok">("idle");
  const [message, setMessage] = useState<string>("");
  const [liveText, setLiveText] = useState<string>("");
  const [isShuffling, setIsShuffling] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<string | null>(initialLockedUntil);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setLockedUntil(initialLockedUntil);
  }, [initialLockedUntil]);

  // Shuffle once on client mount to avoid SSR hydration mismatch
  useEffect(() => {
    const timers = timersRef.current;
    setDigits(shuffleDigits());
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const isLocked = Boolean(lockedUntil && new Date(lockedUntil).getTime() > Date.now());
  const remainMins = isLocked && lockedUntil
    ? Math.max(1, Math.ceil((new Date(lockedUntil).getTime() - Date.now()) / 60000))
    : 0;

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const doShuffle = useCallback((announce = false) => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDigits((prev) => shuffleDigits(prev));
      if (announce) setLiveText("Đã xáo trộn bàn phím số.");
      return;
    }
    setIsShuffling(true);
    schedule(() => {
      setDigits((prev) => shuffleDigits(prev));
      setIsShuffling(false);
      if (announce) setLiveText("Đã xáo trộn bàn phím số.");
    }, 150);
  }, []);

  const handleComplete = useCallback(
    async (entered: string) => {
      if (mode === "setup") {
        if (!setupFirstPin) {
          setSetupFirstPin(entered);
          setVal("");
          setMessage("Nhập lại 6 chữ số mã PIN để xác nhận");
          setLiveText("Vui lòng nhập lại 6 chữ số mã PIN để xác nhận.");
          doShuffle(false);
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
            doShuffle(false);
          }, 900);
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

      // Verify mode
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
            doShuffle(false);
          }, 950);
        }
      } catch {
        setStatus("err");
        setMessage("Không thể kết nối máy chủ. Vui lòng thử lại.");
        schedule(() => {
          setStatus("idle");
          setVal("");
        }, 950);
      }
    },
    [mode, setupFirstPin, doShuffle, onCompleteSetup, onVerifyPin]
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key >= "0" && e.key <= "9") {
      e.preventDefault();
      setPressedKey(e.key);
      schedule(() => setPressedKey(null), 120);
      pushDigit(e.key);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      setPressedKey("back");
      schedule(() => setPressedKey(null), 120);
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
      } ${isShuffling ? "is-shuf" : ""}`}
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
        {digits.slice(0, 9).map((d, idx) => (
          <button
            key={`d-${idx}`}
            type="button"
            className={`u480-k ${pressedKey === String(d) ? "is-dn" : ""}`}
            disabled={isPadDisabled}
            aria-label={`Số ${d}`}
            onClick={() => pushDigit(String(d))}
          >
            <span>{d}</span>
          </button>
        ))}

        <button
          type="button"
          className="u480-k is-fn"
          disabled={isPadDisabled}
          aria-label="Xáo trộn bàn phím số"
          onClick={() => doShuffle(true)}
        >
          Xáo số
        </button>

        <button
          type="button"
          className={`u480-k ${pressedKey === String(digits[9]) ? "is-dn" : ""}`}
          disabled={isPadDisabled}
          aria-label={`Số ${digits[9]}`}
          onClick={() => pushDigit(String(digits[9]))}
        >
          <span>{digits[9]}</span>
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
            ? "Mã PIN 6 số dùng để xác nhận mỗi khi đặt bánh, bảo vệ tài khoản của bạn."
            : "Bàn phím tự động xáo trộn để chống nhìn trộm. Sai quá 5 lần sẽ tạm khóa 15 phút."}
        </p>
      )}

      <p className="u480-live" role="status">
        {liveText}
      </p>
    </div>
  );
}
