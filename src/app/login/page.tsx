"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { GoogleIcon, LoopliAuthShell } from "@/components/auth/LoopliAuthShell";
import { useApp } from "@/components/providers/AppProviders";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "";
  const oauthErr = searchParams.get("error");
  const { refreshUser, refreshCart, toast } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    oauthErr === "google_cancelled"
      ? "Bạn đã hủy đăng nhập Google."
      : oauthErr === "google_not_configured"
      ? "Đăng nhập bằng Google chưa được kích hoạt trên máy chủ này."
      : oauthErr === "founder_google_blocked"
      ? "Tài khoản quản trị cần đăng nhập bằng email và mật khẩu."
      : oauthErr
      ? "Đăng nhập Google không thành công. Vui lòng thử lại."
      : ""
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Đăng nhập thất bại.");
        return;
      }

      await refreshUser();
      await refreshCart();
      toast("Đăng nhập thành công!", "success");

      if (data.user.mustChangePassword) {
        router.push("/founder/security");
      } else if (nextUrl) {
        router.push(nextUrl);
      } else if (data.user.role !== "CUSTOMER") {
        router.push("/founder");
      } else {
        router.push("/dashboard");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoopliAuthShell
      title="Đăng nhập"
      subtitle="Chào mừng bạn quay trở lại với Bếp Bánh Cô Tiên."
    >
      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-[14px] font-bold text-[#10083F] mb-1.5">
            Địa chỉ email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tenban@gmail.com"
            className="w-full rounded-[14px] border border-[#DDD5E4] bg-white px-4 py-3 text-[15.5px] text-[#10083F] outline-none transition focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-[14px] font-bold text-[#10083F]">
              Mật khẩu
            </label>
            <Link href="/forgot-password" className="text-xs font-semibold text-[#10083F] hover:underline">
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPass ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[14px] border border-[#DDD5E4] bg-white px-4 py-3 pr-11 text-[15.5px] text-[#10083F] outline-none transition focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label={showPass ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute right-3 top-3 text-[#58506B] hover:text-[#10083F] cursor-pointer"
            >
              {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-[#3E3752] cursor-pointer">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="rounded border-[#DDD5E4]"
          />
          Ghi nhớ đăng nhập (30 ngày)
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[48px] rounded-full bg-[#10083F] py-3.5 text-[15.5px] font-bold text-white transition hover:bg-[#1D125E] disabled:opacity-60 cursor-pointer"
        >
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3.5">
        <div className="h-px flex-1 bg-[#E6E1EE]" />
        <span className="text-xs font-semibold text-[#58506B]">Hoặc</span>
        <div className="h-px flex-1 bg-[#E6E1EE]" />
      </div>

      <a
        href="/api/auth/google"
        className="flex w-full min-h-[48px] items-center justify-center gap-2.5 rounded-full border border-[#DDD5E4] bg-white py-3 text-[15.5px] font-bold text-[#10083F] transition hover:bg-[#FFF9F5]"
      >
        <GoogleIcon />
        Đăng nhập bằng Google
      </a>

      <p className="mt-5 text-center text-sm text-[#3E3752]">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="font-bold text-[#10083F] hover:underline">
          Đăng ký ngay
        </Link>
      </p>

      <p className="mt-4 text-center text-[13px] leading-relaxed text-[#58506B]">
        Bằng việc tiếp tục, bạn đồng ý với{" "}
        <Link href="/policies" className="font-bold text-[#10083F] hover:underline">
          Điều khoản &amp; Chính sách bảo mật
        </Link>{" "}
        của Bếp Bánh Cô Tiên.
      </p>
    </LoopliAuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
