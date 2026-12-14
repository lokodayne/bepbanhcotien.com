"use client";

import React, { useEffect, useState } from "react";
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

export default function FounderCustomersPage() {
  const { toast } = useApp();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [rewardTarget, setRewardTarget] = useState<CustomerRow | null>(null);
  const [deltaPoints, setDeltaPoints] = useState("10");
  const [rewardReason, setRewardReason] = useState("");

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
    </div>
  );
}
