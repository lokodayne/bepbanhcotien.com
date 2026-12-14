"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { GoogleIcon, LoopliAuthShell } from "@/components/auth/LoopliAuthShell";
import { useApp } from "@/components/providers/AppProviders";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, refreshCart, toast } = useApp();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, confirmPassword, acceptTerms }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Đăng ký thất bại.");
        return;
      }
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
      title="Tạo tài khoản mới"
      subtitle="Đăng ký nhanh để dùng ngay và nhận 2 mã giảm giá 15% (tối đa 45.000đ) cùng 3 mã miễn phí giao hàng."
    >
      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {errorMsg}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-3.5">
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
          <label htmlFor="reg-email" className="block text-[14px] font-bold text-[#10083F] mb-1">
            Địa chỉ email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tenban@gmail.com"
            className="w-full rounded-[14px] border border-[#DDD5E4] bg-white px-4 py-2.5 text-[15.5px] text-[#10083F] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
          />
        </div>

        <div>
          <label htmlFor="reg-pass" className="block text-[14px] font-bold text-[#10083F] mb-1">
            Mật khẩu (tối thiểu 8 ký tự)
          </label>
          <div className="relative">
            <input
              id="reg-pass"
              type={showPass ? "text" : "password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[14px] border border-[#DDD5E4] bg-white px-4 py-2.5 pr-11 text-[15.5px] text-[#10083F] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              aria-label="Hiện/ẩn mật khẩu"
              className="absolute right-3 top-2.5 text-[#58506B] cursor-pointer"
            >
              {showPass ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="reg-confirm" className="block text-[14px] font-bold text-[#10083F] mb-1">
            Nhập lại mật khẩu
          </label>
          <input
            id="reg-confirm"
            type={showPass ? "text" : "password"}
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-[14px] border border-[#DDD5E4] bg-white px-4 py-2.5 text-[15.5px] text-[#10083F] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
          />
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

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[48px] rounded-full bg-[#10083F] py-3.5 text-[15.5px] font-bold text-white transition hover:bg-[#1D125E] disabled:opacity-60 cursor-pointer"
        >
          {loading ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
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
        Đăng ký bằng Google
      </a>

      <p className="mt-5 text-center text-sm text-[#3E3752]">
        Đã có tài khoản?{" "}
        <Link href="/login" className="font-bold text-[#10083F] hover:underline">
          Đăng nhập
        </Link>
      </p>
    </LoopliAuthShell>
  );
}
