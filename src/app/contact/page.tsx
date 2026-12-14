"use client";

import React, { useState } from "react";
import { MessageSquare, Phone } from "lucide-react";
import { Button, Card, Input, Textarea } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

export default function ContactPage() {
  const { toast } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, message }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Không thể gửi liên hệ.", "error");
        return;
      }
      setSent(true);
      toast("Đã gửi tin nhắn tới Bếp Bánh Cô Tiên.", "success");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
      <div className="md:col-span-5 space-y-5">
        <h1 className="font-serif-heading text-4xl font-bold">Liên hệ hỗ trợ</h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Nhắn tin sđt 0989223122 để hỗ trợ nhanh nhất về đơn hàng, giao bánh hoặc góp ý dịch vụ.
        </p>

        <Card className="p-5 space-y-3">
          <div className="text-sm font-bold">Kênh hỗ trợ trực tiếp</div>
          <p className="text-xs text-[var(--text-secondary)]">Hotline / Zalo: 0989 223122</p>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href="sms:0989223122"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#10083F] text-xs font-bold text-white"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Nhắn tin ngay
            </a>
            <a
              href="tel:0989223122"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F6DDE0] text-xs font-bold text-[#10083F]"
            >
              <Phone className="h-3.5 w-3.5" /> Gọi ngay
            </a>
          </div>
        </Card>
      </div>

      <Card className="md:col-span-7 p-6 sm:p-8">
        {sent ? (
          <div className="rounded-xl bg-[#EEF2DA] p-4 text-sm text-[#353D10] font-medium">
            Cảm ơn bạn đã liên hệ! Bếp Bánh Cô Tiên đã ghi nhận tin nhắn và sẽ phản hồi sớm nhất.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-serif-heading text-2xl font-bold">Gửi lời nhắn cho Bếp</h2>
            <Input label="Họ tên" required value={name} onChange={(e) => setName(e.target.value)} />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input label="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <Textarea
              label="Nội dung"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <Button type="submit" size="lg" loading={sending}>
              Gửi tin nhắn
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
