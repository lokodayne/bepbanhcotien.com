"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoopliAuthShell } from "@/components/auth/LoopliAuthShell";
import { useApp } from "@/components/providers/AppProviders";

function LinkAccountForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") || "";
  const { refreshUser, toast } = useApp();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/link-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErrorMsg(d.error || "Không thể liên kết tài khoản.");
        return;
      }
      await refreshUser();
      toast("Đã liên kết tài khoản Google thành công!", "success");
      router.push("/account");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LoopliAuthShell
      title="Xác nhận liên kết Google"
      subtitle="Email này đã có tài khoản mật khẩu. Nhập mật khẩu hiện tại để xác minh quyền sở hữu trước khi liên kết Google."
    >
      {errorMsg ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
          {errorMsg}
        </div>
      ) : null}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="link-pass" className="block text-[13px] font-bold text-[#252033] mb-1">
            Mật khẩu hiện tại
          </label>
          <input
            id="link-pass"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-[12px] border border-[#E6E1EE] px-3.5 py-3 text-[15px] outline-none focus:border-[#10083F]"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !token}
          className="w-full rounded-full bg-[#10083F] py-3.5 text-[15px] font-bold text-white hover:bg-[#1D125E] cursor-pointer"
        >
          {loading ? "Đang xác minh..." : "Xác nhận & Liên kết Google"}
        </button>
      </form>
    </LoopliAuthShell>
  );
}

export default function LinkAccountPage() {
  return (
    <Suspense fallback={null}>
      <LinkAccountForm />
    </Suspense>
  );
}
