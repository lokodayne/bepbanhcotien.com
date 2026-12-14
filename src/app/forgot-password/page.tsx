"use client";

import React, { useState } from "react";
import Link from "next/link";
import { LoopliAuthShell } from "@/components/auth/LoopliAuthShell";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await res.json();
      setSubmittedMsg(
        d.message || "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoopliAuthShell
      title="Quên mật khẩu"
      subtitle="Nhập email tài khoản để nhận liên kết đặt lại mật khẩu (hiệu lực 30 phút, dùng 1 lần)."
    >
      {submittedMsg ? (
        <div className="rounded-xl border border-[#A2AD55]/40 bg-[#EEF2DA] p-4 text-sm text-[#353D10]">
          {submittedMsg}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="block text-[13px] font-bold text-[#252033] mb-1.5">
              Email
            </label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@example.com"
              className="w-full rounded-[12px] border border-[#E6E1EE] bg-white px-3.5 py-3 text-[15px] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#10083F] py-3.5 text-[15px] font-bold text-white hover:bg-[#1D125E] cursor-pointer"
          >
            {loading ? "Đang gửi..." : "Gửi liên kết đặt lại mật khẩu"}
          </button>
        </form>
      )}
      <p className="mt-5 text-center text-sm text-[#58506B]">
        <Link href="/login" className="font-bold text-[#10083F] hover:underline">
          ← Quay lại đăng nhập
        </Link>
      </p>
    </LoopliAuthShell>
  );
}
