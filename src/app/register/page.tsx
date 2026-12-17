"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LoopliAuthShell } from "@/components/auth/LoopliAuthShell";
import { useApp } from "@/components/providers/AppProviders";
import {
  SignupPasswordField,
  SignupWakeButton,
  evaluatePasswordStrength,
} from "@/components/ux/SignupPasswordField";
import { PinKeypad } from "@/components/ux/PinKeypad";
import { SensitivePrivacyGuard } from "@/components/ux/SensitivePrivacyGuard";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, refreshCart, toast } = useApp();

  const [step, setStep] = useState<"info" | "pin">("info");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoopliAuthShell
      title={step === "info" ? "Tạo tài khoản mới" : "Thiết lập mã PIN đặt hàng"}
      subtitle={
        step === "info"
          ? "Đăng ký nhanh để dùng ngay và nhận 2 mã giảm giá 15% (tối đa 45.000đ) cùng 3 mã miễn phí giao hàng."
          : "Tạo mã PIN bảo mật gồm 6 chữ số để xác nhận mỗi lần đặt bánh."
      }
    >
      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      <SensitivePrivacyGuard label="Khu vực nhập mật khẩu & mã PIN 6 số đang được che đen để chống lộ thông tin.">
      {step === "info" ? (
        <form onSubmit={handleContinueToPin} className="space-y-3.5">
          <div>
            <label htmlFor="reg-name" className="block text-[14px] font-bold text-[#10083F] dark:text-[#F7F4FB] mb-1">
              Họ và tên
            </label>
            <input
              id="reg-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nguyễn Thị Lan"
              className="w-full rounded-[14px] border border-[#DDD5E4] bg-[var(--surface-card)] px-4 py-2.5 text-[15.5px] text-[var(--text-primary)] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
            />
          </div>

          <div>
            <label htmlFor="reg-phone" className="block text-[14px] font-bold text-[#10083F] dark:text-[#F7F4FB] mb-1">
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
              className="w-full rounded-[14px] border border-[#DDD5E4] bg-[var(--surface-card)] px-4 py-2.5 text-[15.5px] text-[var(--text-primary)] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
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
            <label htmlFor="reg-confirm" className="block text-[14px] font-bold text-[#10083F] dark:text-[#F7F4FB] mb-1">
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
              className="w-full rounded-[14px] border border-[#DDD5E4] bg-[var(--surface-card)] px-4 py-2.5 text-[15.5px] text-[var(--text-primary)] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
            />
            {confirmPassword && confirmPassword !== password ? (
              <p className="mt-1 text-xs font-medium text-red-600">Mật khẩu nhập lại chưa khớp.</p>
            ) : null}
          </div>

          <label className="flex items-start gap-2 text-sm text-[var(--text-secondary)] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              required
              className="mt-1"
            />
            <span>
              Tôi đồng ý với{" "}
              <Link href="/policies" className="font-bold text-[var(--text-primary)] underline">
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
          <div className="flex items-center justify-between rounded-2xl bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-[#119C72]" />
              Bước 2/2: Bảo vệ đơn hàng bằng mã PIN
            </span>
            <button
              type="button"
              onClick={() => setStep("info")}
              disabled={loading}
              className="inline-flex items-center gap-1 font-bold text-[var(--text-primary)] hover:underline cursor-pointer"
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

      <p className="mt-5 text-center text-sm text-[var(--text-secondary)]">
        Đã có tài khoản?{" "}
        <Link href="/login" className="font-bold text-[var(--text-primary)] hover:underline">
          Đăng nhập
        </Link>
      </p>
    </LoopliAuthShell>
  );
}
