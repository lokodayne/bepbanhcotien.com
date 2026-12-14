"use client";

import React, { useState } from "react";
import { Button, Card, Input } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

export default function FounderSecurityPage() {
  const { user, refreshUser, toast } = useApp();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Đổi mật khẩu thất bại.", "error");
        return;
      }
      await refreshUser();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast("Đã cập nhật mật khẩu thành công.", "success");
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">Bảo mật tài khoản</h1>

      {user?.mustChangePassword ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
          Bạn đang sử dụng mật khẩu khởi tạo ban đầu. Vui lòng đổi mật khẩu mới trước khi tiếp tục
          sử dụng các chức năng quản trị.
        </div>
      ) : null}

      <Card className="p-6 space-y-4">
        <h2 className="text-xl font-extrabold text-[var(--text-primary)]">Đổi mật khẩu</h2>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Mật khẩu hiện tại"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            label="Mật khẩu mới (tối thiểu 10 ký tự)"
            type="password"
            required
            minLength={10}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <Input
            label="Nhập lại mật khẩu mới"
            type="password"
            required
            minLength={10}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <Button type="submit" loading={savingPass}>
            Cập nhật mật khẩu
          </Button>
        </form>
      </Card>
    </div>
  );
}
