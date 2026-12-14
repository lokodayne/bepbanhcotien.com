"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Ticket } from "lucide-react";
import { Card, EmptyState, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateVi } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface VoucherItem {
  id: string;
  code: string;
  title: string;
  description: string | null;
  expiresAt: string;
  usable: boolean;
  statusReason: string;
  isWelcomeGift: boolean;
  isSlaCompensation: boolean;
}

export default function VouchersPage() {
  const router = useRouter();
  const { user, authLoading, toast } = useApp();
  const [vouchers, setVouchers] = useState<VoucherItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/vouchers");
      return;
    }
    fetch("/api/vouchers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setVouchers(d.vouchers || []))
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Mã giảm giá của tôi</h1>
        <Link
          href="/checkout"
          className="inline-flex min-h-[42px] items-center rounded-full bg-[#F6DDE0] px-4 text-sm font-bold text-[#10083F] hover:bg-[#F8C9D0] transition-colors"
        >
          Dùng ngay khi thanh toán →
        </Link>
      </div>

      {vouchers.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-10 w-10" />}
          title="Chưa có mã giảm giá nào"
          description="Mã quà chào mừng và ưu đãi dành riêng cho tài khoản của bạn sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {vouchers.map((v) => (
            <Card key={v.id} className={`p-5 space-y-3 ${!v.usable ? "opacity-65" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(v.code);
                    setCopiedId(v.id);
                    setTimeout(() => setCopiedId(null), 1400);
                    toast(`Đã sao chép mã ${v.code}`, "success");
                  }}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#F6DDE0] px-3.5 font-mono text-sm font-extrabold text-[#10083F] hover:bg-[#F8C9D0] transition-colors cursor-pointer"
                >
                  <span>{v.code}</span>
                  {copiedId === v.id ? (
                    <Check className="h-3.5 w-3.5 text-[#4D571B]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                <StatusBadge label={v.statusReason} tone={v.usable ? "success" : "neutral"} />
              </div>
              <div>
                <h2 className="font-bold text-[15.5px] text-[var(--text-primary)]">{v.title}</h2>
                {v.description ? (
                  <p className="text-sm text-[var(--text-secondary)] mt-1">{v.description}</p>
                ) : null}
              </div>
              <div className="text-xs font-medium text-[var(--text-muted)]">
                Hạn sử dụng: {formatDateVi(v.expiresAt)}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
