"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, CheckCircle2, Coins, Gift } from "lucide-react";
import { Card, EmptyState, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateTimeVi } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";
import { CoinTicker } from "@/components/ux/CoinTicker";
import { GiftBoxReveal, type GiftRevealData } from "@/components/ux/GiftBoxReveal";
import "@/components/ux/motion60.css";

interface ActiveEventItem {
  id: string;
  code: string;
  title: string;
  description: string | null;
  badgeText: string | null;
}

export default function RewardsPage() {
  const router = useRouter();
  const { user, authLoading, refreshUser, toast } = useApp();
  const [balance, setBalance] = useState(0);
  const [streak, setStreak] = useState(0);
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [nextDay, setNextDay] = useState(1);
  const [txs, setTxs] = useState<Array<{ id: string; deltaPoints: number; reason: string; createdAt: string }>>([]);
  const [activeEvents, setActiveEvents] = useState<ActiveEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [giftPopup, setGiftPopup] = useState<GiftRevealData | null>(null);

  const loadRewards = useCallback(async () => {
    const res = await fetch("/api/rewards", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setBalance(d.balancePoints || 0);
      setStreak(d.checkInStreak || 0);
      setCheckedInToday(Boolean(d.checkedInToday));
      setNextDay(d.nextDay || 1);
      setTxs(d.transactions || []);
      setActiveEvents(d.activeEvents || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/rewards");
      return;
    }
    void loadRewards();
  }, [authLoading, user, router, loadRewards]);

  const handleCheckIn = async () => {
    if (checkingIn || checkedInToday) return;
    setCheckingIn(true);
    try {
      const res = await fetch("/api/rewards/checkin", { method: "POST" });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Không thể điểm danh lúc này.", "error");
        return;
      }
      setGiftPopup({
        day: d.day,
        baseCoins: d.baseCoins,
        giftCoins: d.giftCoins,
        totalAdded: d.totalAdded,
        balancePoints: d.balancePoints,
      });
      toast(
        d.day === 7
          ? `Mở hộp quà Ngày 7 nhận +${d.totalAdded.toLocaleString("vi-VN")} TiênCoins!`
          : `Điểm danh Ngày ${d.day} nhận +${d.totalAdded} TiênCoins!`,
        "success"
      );
      await Promise.all([loadRewards(), refreshUser()]);
    } finally {
      setCheckingIn(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-4">
        <Skeleton className="m60-shimmer h-36 w-full" />
        <Skeleton className="m60-shimmer h-48 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Ví TiênCoins &amp; Điểm danh</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Quy đổi trực tiếp: <strong>1 TiênCoin = 1đ</strong> khi bật dùng xu lúc đặt hàng.
          </p>
        </div>
        <Link
          href="/checkout"
          className="m60-press-sm inline-flex min-h-[42px] items-center rounded-full bg-[#10083F] px-5 text-xs font-bold text-white hover:bg-[#1D125E] dark:bg-[#F6DDE0] dark:text-[#10083F]"
        >
          Dùng TiênCoins đặt bánh →
        </Link>
      </div>

      {/* Balance Card */}
      <div className="rounded-[24px] border border-[#EABAC2] bg-gradient-to-br from-[#FDF2F4] via-[#FFF9F5] to-[#FFF3E8] dark:from-[#231B36] dark:via-[#1D1830] dark:to-[#28202E] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[var(--shadow-card)]">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#7A3548] dark:text-[#F8C9D0]">
            Số dư TiênCoins hiện có
          </p>
          <p className="text-4xl font-extrabold tabular-nums text-[var(--text-primary)] mt-1">
            <CoinTicker value={balance} /> <span className="text-lg font-bold">xu</span>
          </p>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5">
            Tương đương giảm tối đa <strong><CoinTicker value={balance} />đ</strong> khi bật dùng hết xu ở bước thanh toán.
          </p>
        </div>
        <div className="m60-coin-pop flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-white/10 text-[#D97706] shadow-xs">
          <Coins className="h-9 w-9" />
        </div>
      </div>

      <GiftBoxReveal data={giftPopup} onClose={() => setGiftPopup(null)} />

      {/* 7-Day Check-In Grid */}
      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-heading text-2xl font-bold">Bảng điểm danh 7 ngày</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Ngày 1–6 nhận 100 xu/ngày · Ngày 7 nhận 500 xu + 1 hộp quà từ 300–1.500 xu.
            </p>
          </div>
          <button
            type="button"
            disabled={checkedInToday || checkingIn}
            onClick={handleCheckIn}
            className={`m60-press-sm min-h-[44px] inline-flex items-center gap-2 rounded-full px-6 text-sm font-bold transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
              checkedInToday
                ? "bg-[#EEF2DA] text-[#3B4412]"
                : "bg-[#10083F] text-white hover:bg-[#1D125E] dark:bg-[#F6DDE0] dark:text-[#10083F]"
            }`}
          >
            {checkedInToday ? (
              <>
                <CheckCircle2 className="h-4 w-4" /> Đã điểm danh hôm nay
              </>
            ) : checkingIn ? (
              "Đang điểm danh..."
            ) : (
              <>
                <Award className="h-4 w-4" /> Điểm danh Ngày {nextDay}
              </>
            )}
          </button>
        </div>

        <div className="m60-stagger grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[1, 2, 3, 4, 5, 6, 7].map((day) => {
            const done = day <= streak;
            const isTodayTarget = !checkedInToday && day === nextDay;
            const isDay7 = day === 7;
            return (
              <div
                key={day}
                className={`relative rounded-2xl border p-3.5 text-center space-y-1.5 transition ${
                  isTodayTarget ? "m60-streak-today " : ""
                }${
                  done
                    ? "border-[#A2AD55] bg-[#EEF2DA]/70 dark:bg-[#232A18]"
                    : isTodayTarget
                      ? "border-2 border-[#10083F] bg-[#FDF2F4] dark:border-[#F8C9D0] dark:bg-[#2A2042]"
                      : isDay7
                        ? "border-amber-300 bg-amber-50/70 dark:bg-amber-950/25"
                        : "border-[var(--border-subtle)] bg-[var(--surface-page)]"
                }`}
              >
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  Ngày {day}
                </div>
                <div
                  className={`mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white dark:bg-white/10 shadow-2xs ${
                    done ? "m60-coin-pop" : ""
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="h-5 w-5 text-[#119C72]" />
                  ) : isDay7 ? (
                    <Gift className="h-5 w-5 text-amber-600" />
                  ) : (
                    <Coins className="h-5 w-5 text-[#D97706]" />
                  )}
                </div>
                <div className="text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
                  {isDay7 ? "+500 xu" : "+100 xu"}
                </div>
                {isDay7 ? (
                  <div className="text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
                    + Hộp quà 300–1.500 xu
                  </div>
                ) : (
                  <div className="text-[10.5px] text-[var(--text-muted)]">
                    {done ? "Đã nhận" : isTodayTarget ? "Hôm nay" : "Chờ nhận"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Active Shopping Events */}
      {activeEvents.length > 0 ? (
        <div className="space-y-3">
          <h2 className="font-display text-xl font-extrabold">Sự kiện mua hàng đang bật</h2>
          <div className="m60-stagger grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeEvents.map((ev) => (
              <Card key={ev.id} className="p-4 flex items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-[var(--text-primary)]">{ev.title}</div>
                  {ev.description ? (
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{ev.description}</p>
                  ) : null}
                </div>
                {ev.badgeText ? <StatusBadge label={ev.badgeText} tone="success" /> : null}
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      {/* History */}
      <div className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">Lịch sử TiênCoins</h2>
        {txs.length === 0 ? (
          <EmptyState
            title="Chưa có giao dịch TiênCoins"
            description="Hãy bấm Điểm danh hôm nay để nhận ngay 100 TiênCoins đầu tiên."
          />
        ) : (
          <Card className="m60-stagger divide-y divide-[var(--border-subtle)]">
            {txs.map((tx) => (
              <div key={tx.id} className="p-4 flex items-center justify-between gap-4 text-[15px]">
                <div>
                  <div className="font-bold text-[var(--text-primary)]">{tx.reason}</div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {formatDateTimeVi(tx.createdAt)}
                  </div>
                </div>
                <span
                  className={`font-extrabold tabular-nums shrink-0 ${
                    tx.deltaPoints > 0 ? "text-[#119C72]" : "text-red-700"
                  }`}
                >
                  {tx.deltaPoints > 0 ? `+${tx.deltaPoints.toLocaleString("vi-VN")}` : tx.deltaPoints.toLocaleString("vi-VN")} xu
                </span>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
