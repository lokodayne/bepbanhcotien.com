"use client";

import React, { useEffect, useState } from "react";
import { Button, Card, Input, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

interface StaffRow {
  id: string;
  email: string;
  name: string;
  role: string;
  status: string;
}

export default function FounderStaffPage() {
  const { toast } = useApp();
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("STAFF");
  const [initialPassword, setInitialPassword] = useState("");

  const load = () => {
    fetch("/api/founder/staff", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { staff: [] }))
      .then((d) => setStaff(d.staff || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/founder/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, role, initialPassword }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Tạo nhân viên thất bại.", "error");
      return;
    }
    toast("Đã tạo tài khoản nhân viên.", "success");
    setName("");
    setEmail("");
    setInitialPassword("");
    load();
  };

  const toggleLock = async (s: StaffRow) => {
    const res = await fetch(`/api/founder/staff/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: s.status === "ACTIVE" ? "LOCKED" : "ACTIVE" }),
    });
    if (res.ok) {
      toast("Đã cập nhật trạng thái nhân viên.", "success");
      load();
    }
  };

  if (loading) return <Skeleton className="h-72 w-full" />;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold">Quản lý nhân sự</h1>

      <Card className="p-6">
        <h2 className="text-xl font-extrabold mb-4">Tạo tài khoản Quản trị / Nhân viên</h2>
        <form onSubmit={createStaff} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Họ tên" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Select label="Vai trò" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="STAFF">STAFF</option>
            <option value="ADMIN">ADMIN</option>
          </Select>
          <Input
            label="Mật khẩu khởi tạo (>=10 ký tự)"
            type="password"
            required
            minLength={10}
            value={initialPassword}
            onChange={(e) => setInitialPassword(e.target.value)}
          />
          <div>
            <Button type="submit">Tạo nhân viên</Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 text-xs uppercase text-[var(--text-muted)]">
            <tr>
              <th className="p-4">Nhân sự</th>
              <th className="p-4">Vai trò</th>
              <th className="p-4">Trạng thái</th>
              <th className="p-4">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {staff.map((s) => (
              <tr key={s.id}>
                <td className="p-4">
                  <div className="font-bold">{s.name}</div>
                  <div className="text-xs text-[var(--text-muted)]">{s.email}</div>
                </td>
                <td className="p-4"><StatusBadge label={s.role} tone="info" /></td>
                <td className="p-4"><StatusBadge label={s.status} tone={s.status === "ACTIVE" ? "success" : "danger"} /></td>
                <td className="p-4">
                  {s.role !== "FOUNDER" ? (
                    <Button size="sm" variant="outline" onClick={() => toggleLock(s)}>
                      {s.status === "ACTIVE" ? "Khóa" : "Mở khóa"}
                    </Button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
