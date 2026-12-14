"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LoopliAuthShell } from "@/components/auth/LoopliAuthShell";

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErrorMsg(d.error || "Không thể đặt lại mật khẩu.");
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/login"), 1800);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoopliAuthShell title="Đặt lại mật khẩu" subtitle="Nhập mật khẩu mới cho tài khoản của bạn.">
      {errorMsg ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {errorMsg}
        </div>
      ) : null}
      {done ? (
        <div className="rounded-xl border border-[#A2AD55]/40 bg-[#EEF2DA] p-4 text-sm text-[#353D10]">
          Đặt lại mật khẩu thành công! Đang chuyển tới trang đăng nhập...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="rp-pass" className="block text-[13px] font-bold text-[#252033] mb-1">
              Mật khẩu mới
            </label>
            <input
              id="rp-pass"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-[12px] border border-[#E6E1EE] px-3.5 py-3 text-[15px] outline-none focus:border-[#10083F]"
            />
          </div>
          <div>
            <label htmlFor="rp-confirm" className="block text-[13px] font-bold text-[#252033] mb-1">
              Nhập lại mật khẩu mới
            </label>
            <input
              id="rp-confirm"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-[12px] border border-[#E6E1EE] px-3.5 py-3 text-[15px] outline-none focus:border-[#10083F]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !token}
            className="w-full rounded-full bg-[#10083F] py-3.5 text-[15px] font-bold text-white hover:bg-[#1D125E] cursor-pointer"
          >
            {loading ? "Đang cập nhật..." : "Lưu mật khẩu mới"}
          </button>
        </form>
      )}
      <p className="mt-5 text-center text-sm">
        <Link href="/login" className="font-bold text-[#10083F] hover:underline">
          Quay lại đăng nhập
        </Link>
      </p>
    </LoopliAuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetForm />
    </Suspense>
  );
}
