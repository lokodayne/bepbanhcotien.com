"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, KeyRound, MessageSquareText } from "lucide-react";
import { Button, Card, Input, Modal, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateVi } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface CustomerRow {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  status: string;
  emailVerifiedAt: string | null;
  deletedAt: string | null;
  createdAt: string;
  rewardAccount: { balancePoints: number } | null;
  _count: { orders: number };
}

interface ResetResult {
  temporaryPassword: string;
  customer: {
    id: string;
    name: string;
    phone: string | null;
    email: string;
  };
}

export default function FounderCustomersPage() {
  const { toast } = useApp();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [rewardTarget, setRewardTarget] = useState<CustomerRow | null>(null);
  const [deltaPoints, setDeltaPoints] = useState("10");
  const [rewardReason, setRewardReason] = useState("");

  const [resetTarget, setResetTarget] = useState<CustomerRow | null>(null);
  const [resetting, setResetting] = useState(false);
  const [resetResult, setResetResult] = useState<ResetResult | null>(null);
  const [copiedMode, setCopiedMode] = useState<"pass" | "msg" | null>(null);

  const load = () => {
    setLoading(true);
    fetch(`/api/founder/customers?q=${encodeURIComponent(q)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const changeStatus = async (id: string, action: string) => {
    const res = await fetch(`/api/founder/customers/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (res.ok) {
      toast("Đã cập nhật trạng thái khách hàng.", "success");
      load();
    }
  };

  const submitReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewardTarget) return;
    const res = await fetch(`/api/founder/customers/${rewardTarget.id}/rewards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deltaPoints: Number(deltaPoints), reason: rewardReason }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Điều chỉnh điểm thất bại.", "error");
      return;
    }
    toast("Đã điều chỉnh điểm thưởng.", "success");
    setRewardTarget(null);
    setRewardReason("");
    load();
  };

  const handleConfirmResetPassword = async () => {
    if (!resetTarget) return;
    setResetting(true);
    try {
      const res = await fetch(`/api/founder/customers/${resetTarget.id}/reset-password`, {
        method: "POST",
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Không thể đặt lại mật khẩu.", "error");
        return;
      }
      setResetResult({
        temporaryPassword: d.temporaryPassword,
        customer: d.customer,
      });
      toast("Đã tạo mật khẩu mới (mã hóa Argon2id).", "success");
    } finally {
      setResetting(false);
    }
  };

  const closeResetModal = () => {
    setResetTarget(null);
    setResetResult(null);
    setCopiedMode(null);
  };

  const copyResetValue = async (mode: "pass" | "msg") => {
    if (!resetResult) return;
    const loginId = resetResult.customer.phone || resetResult.customer.email;
    const text =
      mode === "pass"
        ? resetResult.temporaryPassword
        : `Bếp Bánh Cô Tiên gửi ${resetResult.customer.name} mật khẩu đăng nhập mới:\n• Tài khoản: ${loginId}\n• Mật khẩu mới: ${resetResult.temporaryPassword}\nBạn hãy đăng nhập lại và đổi mật khẩu theo ý muốn trong mục Cài đặt nhé!`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      toast(mode === "pass" ? "Đã sao chép mật khẩu mới." : "Đã sao chép tin nhắn gửi khách.", "success");
      setTimeout(() => setCopiedMode(null), 2500);
    } catch {
      toast("Không thể sao chép tự động, vui lòng bôi đen để copy.", "info");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif-heading text-3xl font-bold">Quản lý khách hàng</h1>
        <div className="w-64">
          <Input placeholder="Tìm tên, email, SĐT..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 text-xs uppercase text-[var(--text-muted)]">
              <tr>
                <th className="p-4">Khách hàng</th>
                <th className="p-4">Trạng thái</th>
                <th className="p-4">Đơn hàng</th>
                <th className="p-4">Điểm thưởng</th>
                <th className="p-4">Ngày tạo</th>
                <th className="p-4">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="p-4">
                    <div className="font-bold">{c.name}</div>
                    {c.phone ? (
                      <div className="text-xs font-semibold text-[#10083F] tabular-nums">{c.phone}</div>
                    ) : null}
                    <div className="text-xs text-[var(--text-muted)]">{c.email}</div>
                  </td>
                  <td className="p-4">
                    <StatusBadge
                      label={c.deletedAt ? "Đã xóa mềm" : c.status}
                      tone={c.status === "ACTIVE" && !c.deletedAt ? "success" : "danger"}
                    />
                  </td>
                  <td className="p-4 tabular-nums">{c._count.orders}</td>
                  <td className="p-4 tabular-nums font-bold">{c.rewardAccount?.balancePoints ?? 0}</td>
                  <td className="p-4 text-xs text-[var(--text-muted)]">{formatDateVi(c.createdAt)}</td>
                  <td className="p-4 flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setResetTarget(c);
                        setResetResult(null);
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5" /> Đặt lại MK
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setRewardTarget(c)}>
                      Điểm
                    </Button>
                    {c.status === "ACTIVE" ? (
                      <Button size="sm" variant="secondary" onClick={() => changeStatus(c.id, "LOCK")}>
                        Khóa
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => changeStatus(c.id, "UNLOCK")}>
                        Mở khóa
                      </Button>
                    )}
                    {c.status !== "BANNED" ? (
                      <Button size="sm" variant="danger" onClick={() => changeStatus(c.id, "BAN")}>
                        Ban
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => changeStatus(c.id, "UNBAN")}>
                        Unban
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={Boolean(rewardTarget)} onClose={() => setRewardTarget(null)} title={`Điều chỉnh điểm: ${rewardTarget?.name}`}>
        <form onSubmit={submitReward} className="space-y-4">
          <Input
            label="Số điểm thay đổi (+ cộng, - trừ)"
            type="number"
            required
            value={deltaPoints}
            onChange={(e) => setDeltaPoints(e.target.value)}
          />
          <Input
            label="Lý do (bắt buộc)"
            required
            value={rewardReason}
            onChange={(e) => setRewardReason(e.target.value)}
            placeholder="Ví dụ: Thưởng khách hàng thân thiết"
          />
          <Button type="submit" className="w-full">
            Xác nhận điều chỉnh
          </Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(resetTarget)}
        onClose={closeResetModal}
        title={resetResult ? "Mật khẩu tạm mới (chỉ hiện 1 lần)" : `Đặt lại mật khẩu: ${resetTarget?.name}`}
      >
        {!resetResult ? (
          <div className="space-y-4">
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Hệ thống sẽ tạo ngẫu nhiên một mật khẩu tạm mới cho khách{" "}
              <strong className="text-[var(--text-primary)]">{resetTarget?.name}</strong> (
              {resetTarget?.phone || resetTarget?.email}), mã hóa Argon2id ngay lập tức và đăng xuất toàn bộ phiên đăng nhập cũ.
            </p>
            <div className="rounded-xl border border-[#EABAC2]/70 bg-[#FDF2F4] p-3 text-xs text-[#10083F]">
              Mật khẩu mới chỉ hiển thị <strong>duy nhất 1 lần</strong> ngay sau khi xác nhận và không được lưu dạng chữ thường trong hệ thống hay Google Sheet.
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={closeResetModal}>
                Hủy
              </Button>
              <Button loading={resetting} onClick={handleConfirmResetPassword}>
                <KeyRound className="h-4 w-4" /> Tạo mật khẩu mới
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#EABAC2] bg-[#FFF9F5] p-4 text-center space-y-1.5">
              <div className="text-xs font-semibold text-[#58506B]">
                Tài khoản: {resetResult.customer.phone || resetResult.customer.email}
              </div>
              <div className="font-mono text-2xl font-extrabold tracking-wider text-[#10083F] select-all">
                {resetResult.temporaryPassword}
              </div>
              <div className="text-[11px] text-[#58506B]">
                Hãy sao chép gửi cho khách qua Zalo/SMS ngay — sau khi đóng hộp thoại này sẽ không thể xem lại.
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button variant="outline" onClick={() => copyResetValue("pass")}>
                {copiedMode === "pass" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copiedMode === "pass" ? "Đã sao chép MK" : "Sao chép mật khẩu"}
              </Button>
              <Button onClick={() => copyResetValue("msg")}>
                {copiedMode === "msg" ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <MessageSquareText className="h-4 w-4" />
                )}
                {copiedMode === "msg" ? "Đã chép tin nhắn" : "Chép tin nhắn gửi khách"}
              </Button>
            </div>

            <Button variant="secondary" className="w-full" onClick={closeResetModal}>
              Hoàn tất &amp; Đóng
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
