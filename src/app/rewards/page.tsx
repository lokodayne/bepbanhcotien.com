"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Award } from "lucide-react";
import { Card, EmptyState, Skeleton } from "@/components/ui/primitives";
import { formatDateTimeVi } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

export default function RewardsPage() {
  const router = useRouter();
  const { user, authLoading } = useApp();
  const [balance, setBalance] = useState(0);
  const [txs, setTxs] = useState<Array<{ id: string; deltaPoints: number; reason: string; createdAt: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/rewards");
      return;
    }
    fetch("/api/rewards", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setBalance(d.balancePoints || 0);
        setTxs(d.transactions || []);
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Điểm thưởng của tôi</h1>

      {/* Light Pastel Balance Card (ScreenBench Consistency) */}
      <div className="rounded-[22px] border border-[#EABAC2] bg-[#FDF2F4] dark:bg-[#231B36] p-6 sm:p-7 flex items-center justify-between gap-4 shadow-[var(--shadow-card)]">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#7A3548] dark:text-[#F8C9D0]">
            Số điểm hiện có
          </p>
          <p className="text-4xl font-extrabold tabular-nums text-[var(--text-primary)] mt-1">
            {balance} điểm
          </p>
          <p className="text-sm text-[var(--text-secondary)] mt-2">
            Điểm thưởng được cộng tự động mỗi khi đơn hàng chuyển khoản VietQR được xác nhận thanh toán.
          </p>
        </div>
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white dark:bg-white/10 text-[#4D571B] dark:text-[#D9E496] shadow-xs">
          <Award className="h-9 w-9" />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-display text-2xl font-extrabold">Lịch sử điểm thưởng</h2>
        {txs.length === 0 ? (
          <EmptyState
            title="Chưa có giao dịch điểm thưởng"
            description="Lịch sử cộng hoặc điều chỉnh điểm thưởng sẽ hiển thị tại đây."
          />
        ) : (
          <Card className="divide-y divide-[var(--border-subtle)]">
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
                    tx.deltaPoints > 0 ? "text-[#4D571B] dark:text-[#D9E496]" : "text-red-700"
                  }`}
                >
                  {tx.deltaPoints > 0 ? `+${tx.deltaPoints}` : tx.deltaPoints} điểm
                </span>
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
