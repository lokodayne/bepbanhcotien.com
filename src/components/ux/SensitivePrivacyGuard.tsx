"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";

/**
 * Privacy protection wrapper applied ONLY to sensitive input zones
 * (Phone + Password login/register and 6-digit Order PIN keypad).
 *
 * - Immediately blacks out the sensitive screen on app switcher / tab blur /
 *   visibility change / PrintScreen / macOS screenshot shortcut / print.
 * - Disables text selection and long-press callout on sensitive fields.
 */
export function SensitivePrivacyGuard({
  children,
  active = true,
  label = "Khu vực bảo mật đang được che đen để chống chụp/lộ thông tin",
}: {
  children: React.ReactNode;
  active?: boolean;
  label?: string;
}) {
  const [blackedOut, setBlackedOut] = useState(false);

  useEffect(() => {
    if (!active) {
      setBlackedOut(false);
      return;
    }

    let flashTimer: number | null = null;

    const triggerFlashBlackout = (ms = 2200) => {
      setBlackedOut(true);
      if (flashTimer) window.clearTimeout(flashTimer);
      flashTimer = window.setTimeout(() => {
        if (document.visibilityState === "visible" && document.hasFocus()) {
          setBlackedOut(false);
        }
      }, ms);
    };

    const onVisibility = () => {
      setBlackedOut(document.visibilityState !== "visible");
    };

    const onBlur = () => {
      setBlackedOut(true);
    };

    const onFocus = () => {
      if (document.visibilityState === "visible") {
        setBlackedOut(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const isPrintScreen = e.key === "PrintScreen";
      const isMacShot =
        e.metaKey && e.shiftKey && (e.key === "3" || e.key === "4" || e.key === "5");
      if (isPrintScreen || isMacShot) {
        triggerFlashBlackout(2500);
      }
    };

    const onBeforePrint = () => setBlackedOut(true);
    const onAfterPrint = () => setBlackedOut(false);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);

    return () => {
      if (flashTimer) window.clearTimeout(flashTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, [active]);

  return (
    <div
      className="relative select-none print:hidden"
      style={{ WebkitTouchCallout: "none", WebkitUserSelect: "none" }}
      data-sensitive-guard="true"
    >
      <div className={blackedOut ? "opacity-0 pointer-events-none" : ""}>{children}</div>

      {blackedOut ? (
        <div
          aria-live="assertive"
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black text-white px-6 text-center gap-3"
        >
          <ShieldAlert className="h-9 w-9 text-[#F8C9D0]" />
          <p className="text-sm font-bold max-w-xs leading-relaxed">{label}</p>
        </div>
      ) : null}
    </div>
  );
}
