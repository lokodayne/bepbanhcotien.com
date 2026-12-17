"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  ScanFace,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { LoopliAuthShell } from "@/components/auth/LoopliAuthShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  SignupPasswordField,
  SignupWakeButton,
  evaluatePasswordStrength,
} from "@/components/ux/SignupPasswordField";
import { PinKeypad } from "@/components/ux/PinKeypad";
import { SensitivePrivacyGuard } from "@/components/ux/SensitivePrivacyGuard";
import {
  enrollPasskey,
  getPasskeyDeviceLabel,
  isDevicePasskeySupported,
  isIosPwaBiometricEligible,
} from "@/lib/pwa-biometric";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, refreshCart, toast } = useApp();

  const [step, setStep] = useState<"info" | "pin" | "passkey">("info");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [passkeySupported, setPasskeySupported] = useState(false);
  const [iosPwaBio, setIosPwaBio] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [passkeyAdded, setPasskeyAdded] = useState(false);
  const [deviceLabel, setDeviceLabel] = useState("Passkey thiết bị");

  useEffect(() => {
    setDeviceLabel(getPasskeyDeviceLabel());
    void isDevicePasskeySupported().then(setPasskeySupported);
    void isIosPwaBiometricEligible().then(setIosPwaBio);
  }, []);

  const passStats = useMemo(() => evaluatePasswordStrength(password), [password]);
  const infoReady =
    name.trim().length >= 2 &&
    phone.trim().length >= 9 &&
    passStats.allValid &&
    confirmPassword === password &&
    acceptTerms;

  const handleContinueToPin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (name.trim().length < 2) {
      setErrorMsg("Vui lòng nhập họ và tên tối thiểu 2 ký tự.");
      return;
    }
    if (!passStats.allValid) {
      setErrorMsg("Mật khẩu cần tối thiểu 8 ký tự, gồm ít nhất 1 chữ số và 1 ký tự đặc biệt.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Mật khẩu nhập lại không khớp.");
      return;
    }
    setStep("pin");
  };

  const handleCompletePin = async (orderPin: string) => {
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          password,
          confirmPassword,
          orderPin,
          acceptTerms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Đăng ký thất bại.");
        setStep("info");
        return;
      }
      setDone(true);
      await refreshUser();
      await refreshCart();
      toast(
        data.message || "Đăng ký thành công! Bạn đã nhận ngay 5 mã giảm giá chào mừng.",
        "success"
      );
      setStep("passkey");
    } finally {
      setLoading(false);
    }
  };

  const handleAddPasskey = async () => {
    setErrorMsg("");
    setPasskeyBusy(true);
    try {
      const res = await enrollPasskey();
      if (!res.ok) {
        setErrorMsg(res.error || "Không thể thêm Passkey trên thiết bị này.");
        return;
      }
      setPasskeyAdded(true);
      await refreshUser();
      toast(res.message || "Đã thêm Passkey thành công!", "success");
      window.setTimeout(() => {
        router.push("/dashboard");
      }, 900);
    } finally {
      setPasskeyBusy(false);
    }
  };

  const stepIndex = step === "info" ? 1 : step === "pin" ? 2 : 3;

  return (
    <LoopliAuthShell
      title={
        step === "info"
          ? "Tạo tài khoản mới"
          : step === "pin"
            ? "Thiết lập mã PIN đặt hàng"
            : "Thêm Passkey bảo mật"
      }
      subtitle={
        step === "info"
          ? "Đăng ký nhanh để dùng ngay và nhận 2 mã giảm giá 15% (tối đa 45.000đ) cùng 3 mã miễn phí giao hàng."
          : step === "pin"
            ? "Tạo mã PIN bảo mật gồm 6 chữ số để xác nhận mỗi lần đặt bánh."
            : "Tài khoản & 5 mã giảm giá chào mừng đã sẵn sàng! Thêm Passkey để đăng nhập một chạm."
      }
    >
      {/* Animated 3-step pill header */}
      <div className="mb-5 grid grid-cols-3 gap-2 text-center" aria-label="Tiến trình đăng ký">
        {[
          { num: 1, label: "Thông tin" },
          { num: 2, label: "Mã PIN 6 số" },
          { num: 3, label: "Passkey" },
        ].map((item) => {
          const active = stepIndex === item.num;
          const completed = stepIndex > item.num;
          return (
            <div
              key={item.num}
              className={`rounded-xl px-2 py-2 text-xs font-bold transition-colors ${
                completed
                  ? "bg-[#EEF2DA] text-[#3B4412]"
                  : active
                    ? "bg-[#10083F] text-white"
                    : "bg-[#F6EFE9] text-[#6C6380]"
              }`}
            >
              {completed ? "✓ " : `${item.num}. `}
              {item.label}
            </div>
          );
        })}
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      {step === "passkey" ? (
        <div className="space-y-5 animate-fade-up">
          <div className="rounded-2xl border border-[#C8D394]/80 bg-[#EEF2DA]/70 p-4 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-[#4D571B] shrink-0 mt-0.5" />
            <div className="text-xs text-[#3B4412] leading-relaxed">
              <strong>Tạo tài khoản thành công!</strong> Bếp đã tặng 5 mã giảm giá vào ví của{" "}
              <strong>{name || phone}</strong>.
            </div>
          </div>

          <div className="rounded-2xl border-2 border-[#10083F]/15 bg-[#FDF2F4]/65 p-5 text-center space-y-3.5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#10083F] text-[#F8C9D0] shadow-sm">
              {passkeyAdded ? (
                <CheckCircle2 className="h-8 w-8 text-[#7EE8C0]" />
              ) : iosPwaBio ? (
                <ScanFace className="h-8 w-8" />
              ) : (
                <Fingerprint className="h-8 w-8" />
              )}
            </div>

            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-[#10083F]">
                {passkeyAdded
                  ? "Đã bật Passkey cho tài khoản!"
                  : iosPwaBio
                    ? "Bật Face ID / Touch ID ngay"
                    : "Thêm Passkey cho thiết bị này"}
              </h2>
              <p className="text-xs text-[#4C4461] leading-relaxed">
                Thiết bị phát hiện: <strong>{deviceLabel}</strong>. Dùng Passkey giúp đăng nhập và
                xác thực đặt bánh nhanh gọn mà không cần gõ mật khẩu.
              </p>
            </div>

            {passkeyAdded ? (
              <p className="text-xs font-bold text-[#119C72]">
                Đang chuyển vào trang tổng quan...
              </p>
            ) : passkeySupported ? (
              <button
                type="button"
                disabled={passkeyBusy}
                onClick={handleAddPasskey}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#10083F] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#1D125E] active:scale-[0.98] transition-[transform,background-color] disabled:opacity-60 cursor-pointer"
              >
                <KeyRound className="h-4 w-4" />
                {passkeyBusy
                  ? "Đang xác thực thiết bị..."
                  : iosPwaBio
                    ? "Thêm Face ID / Touch ID ngay"
                    : "Thêm Passkey ngay"}
              </button>
            ) : (
              <p className="rounded-xl bg-white/80 px-3 py-2 text-xs text-[#58506B]">
                Trình duyệt hiện tại chưa bật Passkey phần cứng. Bạn vẫn có thể bật sau bất kỳ lúc
                nào trong <strong>Cài đặt → Bảo mật</strong> hoặc khi cài ứng dụng PWA trên
                iPhone/iPad.
              </p>
            )}
          </div>

          {!passkeyAdded ? (
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="w-full min-h-[44px] rounded-full border border-[#10083F]/20 bg-white px-5 text-sm font-bold text-[#10083F] hover:bg-[#FDF2F4] transition-colors cursor-pointer"
            >
              Vào Bếp Bánh ngay (để sau)
            </button>
          ) : null}
        </div>
      ) : (
        <SensitivePrivacyGuard label="Khu vực nhập mật khẩu & mã PIN 6 số đang được che đen để chống lộ thông tin.">
          {step === "info" ? (
            <form onSubmit={handleContinueToPin} className="space-y-3.5">
              <div>
                <label htmlFor="reg-name" className="block text-[14px] font-bold text-[#10083F] mb-1">
                  Họ và tên
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nguyễn Thị Lan"
                  className="w-full rounded-[14px] border border-[#DDD5E4] bg-white px-4 py-2.5 text-[15.5px] text-[#10083F] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
                />
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-[14px] font-bold text-[#10083F] mb-1">
                  Số điện thoại
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0989 223 122"
                  className="w-full rounded-[14px] border border-[#DDD5E4] bg-white px-4 py-2.5 text-[15.5px] text-[#10083F] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
                />
              </div>

              <div className="pt-1">
                <SignupPasswordField
                  value={password}
                  onChange={setPassword}
                  label="Mật khẩu bảo mật"
                />
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-[14px] font-bold text-[#10083F] mb-1">
                  Nhập lại mật khẩu
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu giống phía trên"
                  className="w-full rounded-[14px] border border-[#DDD5E4] bg-white px-4 py-2.5 text-[15.5px] text-[#10083F] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
                />
                {confirmPassword && confirmPassword !== password ? (
                  <p className="mt-1 text-xs font-medium text-red-600">Mật khẩu nhập lại chưa khớp.</p>
                ) : null}
              </div>

              <label className="flex items-start gap-2 text-sm text-[#3E3752] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={acceptTerms}
                  onChange={(e) => setAcceptTerms(e.target.checked)}
                  required
                  className="mt-1"
                />
                <span>
                  Tôi đồng ý với{" "}
                  <Link href="/policies" className="font-bold text-[#10083F] underline">
                    Điều khoản sử dụng và Chính sách bảo mật
                  </Link>
                  .
                </span>
              </label>

              <SignupWakeButton
                ready={infoReady}
                loading={loading}
                done={done}
                label="Tiếp tục tạo mã PIN 6 số"
                loadingLabel="Đang kiểm tra..."
              />
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl bg-[#FDF2F4] px-3.5 py-2.5 text-xs text-[#3E3752]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#10083F]">
                  <ShieldCheck className="h-4 w-4 text-[#119C72]" />
                  Bước 2/3: Bảo vệ đơn hàng bằng mã PIN
                </span>
                <button
                  type="button"
                  onClick={() => setStep("info")}
                  disabled={loading}
                  className="inline-flex items-center gap-1 font-bold text-[#10083F] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Quay lại
                </button>
              </div>

              <PinKeypad
                mode="setup"
                disabled={loading}
                onCompleteSetup={handleCompletePin}
              />
            </div>
          )}
        </SensitivePrivacyGuard>
      )}

      {step !== "passkey" ? (
        <p className="mt-5 text-center text-sm text-[#3E3752]">
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-bold text-[#10083F] hover:underline">
            Đăng nhập
          </Link>
        </p>
      ) : null}
    </LoopliAuthShell>
  );
}
