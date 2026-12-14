"use client";

import React from "react";
import { Copy, MessageSquare, Phone } from "lucide-react";
import { Button, Modal } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

export function SupportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useApp();

  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText("0989223122");
      toast("Đã sao chép số điện thoại 0989223122", "success");
    } catch {
      toast("Không thể sao chép tự động, vui lòng ghi lại: 0989223122", "info");
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Hỗ trợ khách hàng" maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="rounded-2xl bg-[var(--surface-muted)] border border-[var(--border-subtle)] p-5 text-center">
          <p className="text-base font-bold text-[var(--text-primary)]">
            Nhắn tin sđt 0989223122 để hỗ trợ
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1.5">
            Đội ngũ Bếp Bánh Cô Tiên sẵn sàng hỗ trợ qua SMS, Zalo hoặc cuộc gọi trực tiếp.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href="sms:0989223122"
            className="inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#10083F] text-white font-semibold text-sm hover:bg-[#1D125E] transition"
          >
            <MessageSquare className="h-4 w-4" />
            Nhắn tin ngay
          </a>
          <a
            href="tel:0989223122"
            className="inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#F6DDE0] text-[#10083F] font-semibold text-sm hover:bg-[#F8C9D0] transition"
          >
            <Phone className="h-4 w-4" />
            Gọi ngay
          </a>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <Button variant="outline" size="sm" onClick={copyPhone}>
            <Copy className="h-3.5 w-3.5" />
            Sao chép số điện thoại
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
}
