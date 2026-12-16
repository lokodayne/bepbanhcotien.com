"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Ticket } from "lucide-react";
import { EmptyState } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";
import {
  VoucherTicketCard,
  VoucherTicketSkeleton,
  type VoucherTicketData,
} from "@/components/ux/VoucherTicketCard";

interface VoucherApiItem extends VoucherTicketData {
  usable: boolean;
  statusReason: string;
  isWelcomeGift: boolean;
  isSlaCompensation: boolean;
}

export default function VouchersPage() {
  const router = useRouter();
  const { user, authLoading, toast } = useApp();
  const [vouchers, setVouchers] = useState<VoucherApiItem[]>([]);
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

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Mã giảm giá của tôi</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Chạm vào thẻ ưu đãi để sao chép mã và áp dụng tại bước thanh toán.
          </p>
        </div>
        <Link
          href="/checkout"
          className="inline-flex min-h-[42px] items-center rounded-full bg-[#F6DDE0] px-4 text-sm font-bold text-[#10083F] hover:bg-[#F8C9D0] transition-colors"
        >
          Dùng ngay khi thanh toán →
        </Link>
      </div>

      {loading ? (
        <VoucherTicketSkeleton count={4} />
      ) : vouchers.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-10 w-10" />}
          title="Chưa có mã giảm giá nào"
          description="Mã quà chào mừng và ưu đãi dành riêng cho tài khoản của bạn sẽ xuất hiện tại đây."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vouchers.map((v) => {
            const isExpired = v.statusReason === "Đã hết hạn";
            const isUsed = v.statusReason === "Đã sử dụng";
            return (
              <VoucherTicketCard
                key={v.id}
                voucher={{
                  ...v,
                  isExpired,
                  isUsed,
                  isActive: v.usable || (!isExpired && !isUsed),
                  ownerName: v.isWelcomeGift
                    ? "Quà chào mừng"
                    : v.isSlaCompensation
                      ? "Đền bù giao trễ"
                      : user?.name || null,
                }}
                applied={copiedId === v.id}
                onSelect={() => {
                  navigator.clipboard.writeText(v.code);
                  setCopiedId(v.id);
                  setTimeout(() => setCopiedId(null), 1600);
                  toast(`Đã sao chép mã ${v.code}`, "success");
                }}
                actions={
                  v.usable ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigator.clipboard.writeText(v.code);
                        setCopiedId(v.id);
                        setTimeout(() => setCopiedId(null), 1600);
                        toast(`Đã sao chép mã ${v.code}`, "success");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-bold text-[var(--text-primary)] hover:bg-[#F6DDE0] hover:text-[#10083F] transition cursor-pointer"
                    >
                      {copiedId === v.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#119C72]" /> Đã sao chép
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Sao chép mã
                        </>
                      )}
                    </button>
                  ) : null
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
