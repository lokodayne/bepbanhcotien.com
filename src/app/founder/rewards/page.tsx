"use client";

import React, { useEffect, useState } from "react";
import { Card, Skeleton } from "@/components/ui/primitives";
import { formatDateTimeVi } from "@/lib/utils";

interface RewardTxRow {
  id: string;
  deltaPoints: number;
  reason: string;
  createdAt: string;
  rewardAccount: { user: { name: string; email: string } };
}

export default function FounderRewardsPage() {
  const [txs, setTxs] = useState<RewardTxRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/founder/rewards", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setTxs(d.transactions || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-72 w-full" />;

  return (
    <div className="space-y-6">
      <h1 className="font-serif-heading text-3xl font-bold">Sổ cái điểm thưởng (Immutable Ledger)</h1>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 text-xs uppercase text-[var(--text-muted)]">
            <tr>
              <th className="p-4">Khách hàng</th>
              <th className="p-4">Thay đổi</th>
              <th className="p-4">Lý do</th>
              <th className="p-4">Thời gian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {txs.map((tx) => (
              <tr key={tx.id}>
                <td className="p-4">
                  <div className="font-semibold">{tx.rewardAccount.user.name}</div>
                  <div className="text-xs text-[var(--text-muted)]">{tx.rewardAccount.user.email}</div>
                </td>
                <td className={`p-4 font-bold tabular-nums ${tx.deltaPoints > 0 ? "text-[#4D571B]" : "text-red-600"}`}>
                  {tx.deltaPoints > 0 ? `+${tx.deltaPoints}` : tx.deltaPoints}
                </td>
                <td className="p-4">{tx.reason}</td>
                <td className="p-4 text-xs text-[var(--text-muted)]">{formatDateTimeVi(tx.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
