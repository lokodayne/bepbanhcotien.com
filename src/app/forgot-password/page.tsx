"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Mail,
  MessageCircle,
  Phone,
  ShieldQuestion,
  User,
} from "lucide-react";
import { LoopliAuthShell } from "@/components/auth/LoopliAuthShell";
import { formatDateVi } from "@/lib/utils";
import "@/components/ux/motion60.css";

interface MaskedAccount {
  maskedName: string;
  maskedEmail: string;
  maskedPhone: string | null;
  emailVerified: boolean;
  joinedAt: string;
}

type Step = "email" | "confirm" | "reset";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [account, setAccount] = useState<MaskedAccount | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sentMsg, setSentMsg] = useState("");

  // Bước 1 — tra cứu tài khoản theo email
  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Không tra cứu được. Vui lòng thử lại.");
        return;
      }
      if (!d.found) {
        setError(d.message || "Không tìm thấy tài khoản với email này.");
        return;
      }
      setAccount(d.account);
      setStep("confirm");
    } catch {
      setError("Không kết nối được máy chủ. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  // Bước 3 — gửi liên kết đặt lại qua email
  const handleSendLink = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await res.json();
      setSentMsg(
        d.message ||
          "Nếu email tồn tại trong hệ thống, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu."
      );
    } catch {
      setError("Không gửi được email lúc này. Bạn hãy nhắn Zalo 0989223122 nhé.");
    } finally {
      setLoading(false);
    }
  };

  const restart = () => {
    setStep("email");
    setAccount(null);
    setError("");
    setSentMsg("");
  };

  const subtitle =
    step === "email"
      ? "Nhập email tài khoản để Bếp tìm và xác nhận đúng chủ tài khoản trước khi đặt lại mật khẩu."
      : step === "confirm"
        ? "Kiểm tra thông tin bên dưới. Đúng là tài khoản của bạn thì bấm xác nhận."
        : "Chọn cách đặt lại mật khẩu cho tài khoản đã xác nhận.";

  return (
    <LoopliAuthShell title="Quên mật khẩu" subtitle={subtitle}>
      {/* Chỉ báo 3 bước */}
      <ol className="mb-5 flex items-center gap-1.5" aria-label="Tiến trình đặt lại mật khẩu">
        {(["email", "confirm", "reset"] as Step[]).map((s, idx) => {
          const order: Step[] = ["email", "confirm", "reset"];
          const current = order.indexOf(step);
          const done = idx < current;
          const active = idx === current;
          return (
            <li key={s} className="flex flex-1 items-center gap-1.5">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold transition-colors ${
                  done
                    ? "bg-[#119C72] text-white"
                    : active
                      ? "bg-[#10083F] text-white"
                      : "bg-[#EDE9F3] text-[#9A92AC]"
                }`}
              >
                {done ? "✓" : idx + 1}
              </span>
              <span
                className={`h-1 flex-1 rounded-full transition-colors ${
                  done ? "bg-[#119C72]" : "bg-[#EDE9F3]"
                }`}
              />
            </li>
          );
        })}
      </ol>

      {error ? (
        <div className="m60-toast-morph mb-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-[13.5px] font-semibold text-red-800">
          {error}
        </div>
      ) : null}

      {/* ---------- BƯỚC 1: nhập email ---------- */}
      {step === "email" ? (
        <form onSubmit={handleLookup} className="space-y-4">
          <div>
            <label htmlFor="fp-email" className="mb-1.5 block text-[13px] font-bold text-[#252033]">
              Email tài khoản
            </label>
            <input
              id="fp-email"
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ban@example.com"
              className="w-full rounded-[12px] border border-[#E6E1EE] bg-white px-3.5 py-3 text-[15px] outline-none focus:border-[#10083F] focus:ring-3 focus:ring-[#F6DDE0]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="m60-press-sm w-full cursor-pointer rounded-full bg-[#10083F] py-3.5 text-[15px] font-bold text-white hover:bg-[#1D125E] disabled:opacity-60"
          >
            {loading ? "Đang tìm tài khoản..." : "Tìm tài khoản của tôi"}
          </button>
        </form>
      ) : null}

      {/* ---------- BƯỚC 2: xác nhận đúng người ---------- */}
      {step === "confirm" && account ? (
        <div className="m60-stagger space-y-4">
          <div className="rounded-2xl border-2 border-[#E6E1EE] bg-white p-4">
            <p className="mb-3 flex items-center gap-1.5 text-[12.5px] font-extrabold uppercase tracking-wider text-[#8E86A3]">
              <ShieldQuestion className="h-4 w-4" />
              Đây có phải tài khoản của bạn?
            </p>

            <dl className="space-y-2.5 text-[14px]">
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#8E86A3]" />
                <div className="min-w-0">
                  <dt className="text-[12px] font-semibold text-[#8E86A3]">Họ và tên</dt>
                  <dd className="font-bold text-[#252033]">{account.maskedName}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#8E86A3]" />
                <div className="min-w-0">
                  <dt className="text-[12px] font-semibold text-[#8E86A3]">Email</dt>
                  <dd className="font-bold break-all text-[#252033]">{account.maskedEmail}</dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#8E86A3]" />
                <div className="min-w-0">
                  <dt className="text-[12px] font-semibold text-[#8E86A3]">Số điện thoại</dt>
                  <dd className="font-bold text-[#252033]">
                    {account.maskedPhone || "Chưa cập nhật"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-[#8E86A3]" />
                <div className="min-w-0">
                  <dt className="text-[12px] font-semibold text-[#8E86A3]">Ngày tạo tài khoản</dt>
                  <dd className="font-bold text-[#252033]">{formatDateVi(account.joinedAt)}</dd>
                </div>
              </div>

              {account.emailVerified ? (
                <div className="flex items-center gap-1.5 pt-0.5 text-[12.5px] font-bold text-[#119C72]">
                  <BadgeCheck className="h-4 w-4" />
                  Email đã xác minh
                </div>
              ) : null}
            </dl>

            <p className="mt-3 border-t border-[#EDE9F3] pt-2.5 text-[12px] leading-relaxed text-[#8E86A3]">
              Một phần thông tin được che để bảo vệ tài khoản. Bạn vẫn nhận ra được tài khoản của
              mình qua các ký tự hiển thị.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setStep("reset")}
            className="m60-press-sm w-full cursor-pointer rounded-full bg-[#10083F] py-3.5 text-[15px] font-bold text-white hover:bg-[#1D125E]"
          >
            Đúng, đặt lại mật khẩu tài khoản này
          </button>

          <button
            type="button"
            onClick={restart}
            className="w-full cursor-pointer text-center text-[13.5px] font-bold text-[#58506B] hover:underline"
          >
            Không phải tôi — nhập email khác
          </button>
        </div>
      ) : null}

      {/* ---------- BƯỚC 3: bảng đặt lại mật khẩu ---------- */}
      {step === "reset" && account ? (
        <div className="m60-stagger space-y-4">
          <div className="rounded-xl border border-[#A2AD55]/40 bg-[#EEF2DA] px-3.5 py-2.5 text-[13px] font-semibold text-[#353D10]">
            Đang đặt lại cho: <strong>{account.maskedName}</strong> · {account.maskedEmail}
          </div>

          {/* Cách 1 — Zalo */}
          <div className="rounded-2xl border-2 border-[#0068FF]/35 bg-[#EAF2FF] p-4">
            <p className="flex items-center gap-2 text-[15px] font-extrabold text-[#0A3B86]">
              <MessageCircle className="h-[18px] w-[18px]" />
              Zalo 0989223122 để reset pass
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#2A4E86]">
              Nhắn Zalo số <strong>0989223122</strong> kèm email <strong>{account.maskedEmail}</strong>{" "}
              đã xác nhận ở trên, Bếp sẽ đặt lại mật khẩu giúp bạn. Đây là cách nhanh nhất nếu bạn
              không nhận được email.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href="https://zalo.me/0989223122"
                target="_blank"
                rel="noopener noreferrer"
                className="m60-press-sm inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#0068FF] px-4 text-[13.5px] font-bold text-white hover:bg-[#0055D4]"
              >
                <MessageCircle className="h-4 w-4" />
                Nhắn Zalo ngay
              </a>
              <a
                href="tel:0989223122"
                className="m60-press-sm inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#0068FF]/40 bg-white px-4 text-[13.5px] font-bold text-[#0A3B86] hover:bg-[#F2F7FF]"
              >
                <Phone className="h-4 w-4" />
                Gọi 0989 223 122
              </a>
            </div>
          </div>

          {/* Cách 2 — gửi liên kết qua email */}
          <div className="rounded-2xl border-2 border-[#E6E1EE] bg-white p-4">
            <p className="flex items-center gap-2 text-[15px] font-extrabold text-[#252033]">
              <Mail className="h-[18px] w-[18px] text-[#8E86A3]" />
              Hoặc tự đặt lại qua email
            </p>
            {sentMsg ? (
              <p className="m60-toast-morph mt-2.5 rounded-xl bg-[#EEF2DA] px-3.5 py-2.5 text-[13px] font-semibold text-[#353D10]">
                {sentMsg}
              </p>
            ) : (
              <>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#58506B]">
                  Bếp gửi liên kết đặt lại tới hộp thư của bạn. Liên kết có hiệu lực 30 phút và chỉ
                  dùng được một lần.
                </p>
                <button
                  type="button"
                  onClick={handleSendLink}
                  disabled={loading}
                  className="m60-press-sm mt-3 w-full cursor-pointer rounded-full bg-[#10083F] py-3 text-[14px] font-bold text-white hover:bg-[#1D125E] disabled:opacity-60"
                >
                  {loading ? "Đang gửi..." : "Gửi liên kết đặt lại mật khẩu"}
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={restart}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 text-[13.5px] font-bold text-[#58506B] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Tra cứu email khác
          </button>
        </div>
      ) : null}

      <p className="mt-5 text-center text-sm text-[#58506B]">
        <Link href="/login" className="font-bold text-[#10083F] hover:underline">
          ← Quay lại đăng nhập
        </Link>
      </p>
    </LoopliAuthShell>
  );
}
