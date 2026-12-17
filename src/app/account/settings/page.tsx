"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing, KeyRound, Lock, LogOut, MapPin, Palette, ScanFace, Shield, Trash2, User as UserIcon } from "lucide-react";
import { Button, Input, Modal, Select, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { formatDateVi } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";
import { PinKeypad } from "@/components/ux/PinKeypad";
import { SensitivePrivacyGuard } from "@/components/ux/SensitivePrivacyGuard";
import {
  getNotificationPermissionState,
  subscribeCurrentDeviceToPush,
  unsubscribeCurrentDeviceFromPush,
} from "@/lib/pwa-push";
import {
  enrollPasskey,
  isDevicePasskeySupported,
  isIosPwaBiometricEligible,
} from "@/lib/pwa-biometric";

type SectionKey = "profile" | "addresses" | "preferences" | "notifications" | "security";

interface AddressItem {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  ward: string;
  streetAddress: string;
  note: string | null;
  isDefault: boolean;
}

export default function AccountSettingsPage() {
  const router = useRouter();
  const { user, authLoading, refreshUser, setLang, setAppearance, toast } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);

  const [section, setSection] = useState<SectionKey>("profile");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pushPerm, setPushPerm] = useState<NotificationPermission | "unsupported">("default");
  const [pushBusy, setPushBusy] = useState(false);
  const [iosBioEligible, setIosBioEligible] = useState(false);
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [bioBusy, setBioBusy] = useState(false);
  const [passkeys, setPasskeys] = useState<Array<{ id: string; deviceLabel: string | null; createdAt: string; lastUsedAt: string | null }>>([]);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [currentPinForChange, setCurrentPinForChange] = useState<string | null>(null);

  const loadPasskeys = () => {
    fetch("/api/auth/webauthn/credentials", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.credentials) setPasskeys(d.credentials);
      })
      .catch(() => {});
  };

  useEffect(() => {
    setPushPerm(getNotificationPermissionState());
    void isIosPwaBiometricEligible().then(setIosBioEligible);
    void isDevicePasskeySupported().then(setPasskeySupported);
    loadPasskeys();
  }, []);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [createdAt, setCreatedAt] = useState("");
  const [providers, setProviders] = useState<string[]>([]);

  const [language, setLanguageState] = useState<"vi" | "en">("vi");
  const [appearance, setAppearanceState] = useState<"light" | "dark" | "system">("light");
  const [notifs, setNotifs] = useState({
    ordersEnabled: true,
    paymentsEnabled: true,
    vouchersEnabled: true,
    rewardsEnabled: true,
    storeNewsEnabled: true,
    emailEnabled: true,
    pushEnabled: false,
  });

  const [sessions, setSessions] = useState<Array<{ id: string; userAgent: string | null; ipAddress: string | null; isCurrent: boolean; createdAt: string }>>([]);

  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [provinces, setProvinces] = useState<Array<{ name: string; wards: string[] }>>([]);
  const [newAddr, setNewAddr] = useState({
    recipientName: "",
    phone: "",
    province: "TP. Hồ Chí Minh",
    ward: "",
    streetAddress: "",
    isDefault: true,
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/account/settings");
      return;
    }

    Promise.all([
      fetch("/api/account/settings", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/account/sessions", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/addresses", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/locations/vietnam").then((r) => r.json()),
    ])
      .then(([sData, sessData, addrData, locData]) => {
        if (sData.settings) {
          setName(sData.settings.name || "");
          setPhone(sData.settings.phone || "");
          setEmail(sData.settings.email || "");
          setAvatarUrl(sData.settings.avatarUrl || null);
          setCreatedAt(sData.settings.createdAt || "");
          setProviders(sData.settings.providers || []);
          setLanguageState(sData.settings.language === "en" ? "en" : "vi");
          setAppearanceState(sData.settings.appearance || "light");
          if (sData.settings.notifications) setNotifs(sData.settings.notifications);
        }
        setSessions(sessData.sessions || []);
        setAddresses(addrData.addresses || []);
        const provs = locData.provinces || [];
        setProvinces(provs);
        if (provs.length > 0) {
          setNewAddr((prev) => ({ ...prev, province: provs[0].name, ward: provs[0].wards[0] || "" }));
        }
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  const saveSettings = async (patch: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch("/api/account/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Lưu thất bại.", "error");
        return;
      }
      await refreshUser();
      toast("Đã lưu thay đổi.", "success");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/account/avatar", { method: "POST", body: fd });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Tải ảnh thất bại.", "error");
      return;
    }
    setAvatarUrl(d.avatarUrl);
    await refreshUser();
    toast("Đã cập nhật ảnh đại diện.", "success");
  };

  const handleRemoveAvatar = async () => {
    await fetch("/api/account/avatar", { method: "DELETE" });
    setAvatarUrl(null);
    await refreshUser();
    toast("Đã xóa ảnh đại diện.", "info");
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newAddr),
    });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Không thể thêm địa chỉ.", "error");
      return;
    }
    const listRes = await fetch("/api/addresses", { cache: "no-store" }).then((r) => r.json());
    setAddresses(listRes.addresses || []);
    setNewAddr((p) => ({ ...p, recipientName: "", phone: "", streetAddress: "" }));
    toast("Đã thêm địa chỉ giao hàng.", "success");
  };

  const handleDeleteAddress = async (id: string) => {
    await fetch(`/api/addresses/${id}`, { method: "DELETE" });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    toast("Đã xóa địa chỉ.", "info");
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    router.push("/login");
  };

  const handleLogoutOthers = async () => {
    const res = await fetch("/api/auth/logout-others", { method: "POST" });
    const d = await res.json();
    const sessRes = await fetch("/api/account/sessions", { cache: "no-store" }).then((r) => r.json());
    setSessions(sessRes.sessions || []);
    toast(`Đã đăng xuất ${d.revokedCount || 0} phiên khác.`, "success");
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1180px] p-6">
        <Skeleton className="h-[600px] w-full" />
      </div>
    );
  }

  const navItems: Array<{ key: SectionKey; label: string; icon: React.ElementType }> = [
    { key: "profile", label: "Hồ sơ cá nhân", icon: UserIcon },
    { key: "addresses", label: "Địa chỉ giao hàng", icon: MapPin },
    { key: "preferences", label: "Giao diện & Ngôn ngữ", icon: Palette },
    { key: "notifications", label: "Thông báo", icon: Bell },
    { key: "security", label: "Bảo mật & Phiên", icon: Shield },
  ];

  const currentProv = provinces.find((p) => p.name === newAddr.province);

  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 py-8">
      {/* Cordial 2-pane Settings Shell */}
      <div className="rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--shadow-modal)] overflow-hidden flex flex-col md:flex-row min-h-[680px]">
        <nav className="w-full md:w-[280px] shrink-0 bg-[var(--surface-sidebar)] border-b md:border-b-0 md:border-r border-[var(--border-subtle)] p-5 space-y-4">
          <div>
            <h1 className="font-serif-heading text-2xl font-bold text-[var(--text-primary)] px-2">
              Cài đặt
            </h1>
            <p className="text-xs text-[var(--text-muted)] px-2 truncate mt-0.5">{email}</p>
          </div>

          <div className="flex md:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const active = section === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSection(item.key)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold shrink-0 transition cursor-pointer ${
                    active
                      ? "bg-[#F6DDE0] text-[#10083F]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <section className="flex-1 p-6 sm:p-10 overflow-y-auto">
          <div className="max-w-[640px] space-y-8">
            {section === "profile" ? (
              <>
                <div>
                  <h2 className="font-serif-heading text-2xl font-bold">Hồ sơ cá nhân</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Ngày tham gia: {createdAt ? formatDateVi(createdAt) : "—"}
                  </p>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-bold">Ảnh đại diện</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="h-[74px] w-[74px] rounded-full bg-[#10083F] text-white flex items-center justify-center overflow-hidden font-serif-heading text-2xl font-bold">
                      {avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
                      ) : (
                        name.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                    <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                      Tải ảnh lên
                    </Button>
                    {avatarUrl ? (
                      <Button variant="ghost" size="sm" onClick={handleRemoveAvatar} className="text-red-600">
                        Xóa ảnh
                      </Button>
                    ) : null}
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">Hỗ trợ JPEG, PNG, WebP tối đa 5MB.</p>
                </div>

                <div className="space-y-4">
                  <Input label="Tên hiển thị" value={name} onChange={(e) => setName(e.target.value)} />
                  <Input label="Email Google / Đăng nhập" value={email} disabled />
                  <Input
                    label="Số điện thoại"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0989 223122"
                  />
                  <Button
                    loading={saving}
                    onClick={() => saveSettings({ name, phone })}
                  >
                    Lưu thông tin hồ sơ
                  </Button>
                </div>
              </>
            ) : null}

            {section === "addresses" ? (
              <>
                <div>
                  <h2 className="font-serif-heading text-2xl font-bold">Địa chỉ giao hàng</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Khi đặt hàng, hệ thống lưu bản chụp địa chỉ để lịch sử đơn hàng không bị thay đổi.
                  </p>
                </div>

                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-xl border border-[var(--border-subtle)] p-4 flex items-start justify-between gap-4"
                    >
                      <div className="text-sm">
                        <div className="font-bold flex items-center gap-2">
                          {addr.recipientName} · {addr.phone}
                          {addr.isDefault ? <StatusBadge label="Mặc định" tone="success" /> : null}
                        </div>
                        <p className="text-[var(--text-secondary)] mt-1">
                          {addr.streetAddress}, {addr.ward}, {addr.province}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAddress(addr.id)}
                        aria-label="Xóa địa chỉ"
                        className="text-red-600 hover:bg-red-50 p-2 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <hr className="border-t border-[var(--border-subtle)]" />

                <form onSubmit={handleAddAddress} className="space-y-4">
                  <h3 className="text-sm font-bold">Thêm địa chỉ mới</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      label="Người nhận"
                      required
                      value={newAddr.recipientName}
                      onChange={(e) => setNewAddr((p) => ({ ...p, recipientName: e.target.value }))}
                    />
                    <Input
                      label="Số điện thoại"
                      required
                      value={newAddr.phone}
                      onChange={(e) => setNewAddr((p) => ({ ...p, phone: e.target.value }))}
                    />
                    <Select
                      label="Tỉnh / Thành phố"
                      value={newAddr.province}
                      onChange={(e) => {
                        const val = e.target.value;
                        const found = provinces.find((pr) => pr.name === val);
                        setNewAddr((p) => ({ ...p, province: val, ward: found?.wards[0] || "" }));
                      }}
                    >
                      {provinces.map((p) => (
                        <option key={p.name} value={p.name}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                    <Select
                      label="Phường / Xã"
                      value={newAddr.ward}
                      onChange={(e) => setNewAddr((p) => ({ ...p, ward: e.target.value }))}
                    >
                      {(currentProv?.wards || []).map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <Input
                    label="Địa chỉ chi tiết"
                    required
                    value={newAddr.streetAddress}
                    onChange={(e) => setNewAddr((p) => ({ ...p, streetAddress: e.target.value }))}
                  />
                  <Button type="submit">Lưu địa chỉ</Button>
                </form>
              </>
            ) : null}

            {section === "preferences" ? (
              <div className="space-y-6">
                <h2 className="font-serif-heading text-2xl font-bold">Giao diện &amp; Ngôn ngữ</h2>

                <Select
                  label="Ngôn ngữ hiển thị"
                  value={language}
                  onChange={(e) => {
                    const val = e.target.value === "en" ? "en" : "vi";
                    setLanguageState(val);
                    setLang(val);
                    saveSettings({ language: val });
                  }}
                >
                  <option value="vi">Tiếng Việt</option>
                  <option value="en">English</option>
                </Select>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold">Chế độ giao diện</label>
                  <div className="grid grid-cols-3 gap-3">
                    {(["light", "dark", "system"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          setAppearanceState(mode);
                          setAppearance(mode);
                          saveSettings({ appearance: mode });
                        }}
                        className={`rounded-xl border py-3 text-sm font-semibold capitalize cursor-pointer ${
                          appearance === mode
                            ? "border-[#10083F] bg-[#F6DDE0] text-[#10083F]"
                            : "border-[var(--border-subtle)] hover:bg-[var(--surface-muted)]"
                        }`}
                      >
                        {mode === "light" ? "Sáng (Pastel)" : mode === "dark" ? "Tối" : "Theo máy"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            {section === "notifications" ? (
              <div className="space-y-6">
                <h2 className="font-serif-heading text-2xl font-bold">Tùy chọn thông báo</h2>

                {/* PWA Web Push device card */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <BellRing className="h-5 w-5 text-[#10083F] dark:text-[#F8C9D0] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-bold">Thông báo đẩy PWA trên thiết bị này</div>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                        Nhận thông báo tức thời khi có đơn mới, cần xác nhận, đối soát VietQR, giao hàng, voucher hoặc sự cố.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {pushPerm === "granted" && notifs.pushEnabled ? (
                      <>
                        <StatusBadge label="Đã bật" tone="success" />
                        <Button
                          variant="outline"
                          size="sm"
                          loading={pushBusy}
                          onClick={async () => {
                            setPushBusy(true);
                            try {
                              await unsubscribeCurrentDeviceFromPush();
                              const next = { ...notifs, pushEnabled: false };
                              setNotifs(next);
                              await saveSettings({ notifications: next });
                            } finally {
                              setPushBusy(false);
                            }
                          }}
                        >
                          Tắt
                        </Button>
                      </>
                    ) : pushPerm === "denied" ? (
                      <StatusBadge label="Trình duyệt đang chặn" tone="danger" />
                    ) : pushPerm === "unsupported" ? (
                      <StatusBadge label="Không hỗ trợ" tone="neutral" />
                    ) : (
                      <Button
                        size="sm"
                        loading={pushBusy}
                        onClick={async () => {
                          setPushBusy(true);
                          try {
                            const perm = await Notification.requestPermission();
                            setPushPerm(perm);
                            if (perm === "granted") {
                              const res = await subscribeCurrentDeviceToPush(true);
                              if (res.ok) {
                                setNotifs((prev) => ({ ...prev, pushEnabled: true }));
                                toast("Đã bật thông báo đẩy PWA trên thiết bị này.", "success");
                              } else {
                                toast("Đã cấp quyền thông báo nhưng chưa đồng bộ được máy chủ push.", "info");
                              }
                            } else {
                              toast("Bạn cần chọn Cho phép để nhận thông báo đẩy.", "error");
                            }
                          } finally {
                            setPushBusy(false);
                          }
                        }}
                      >
                        Bật thông báo đẩy
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  {[
                    { key: "ordersEnabled", label: "Cập nhật trạng thái đơn hàng" },
                    { key: "paymentsEnabled", label: "Xác nhận thanh toán VietQR & hoàn tiền" },
                    { key: "vouchersEnabled", label: "Voucher & quà tặng mới" },
                    { key: "rewardsEnabled", label: "Thay đổi điểm thưởng" },
                    { key: "storeNewsEnabled", label: "Tin tức từ Bếp Bánh Cô Tiên" },
                    { key: "emailEnabled", label: "Nhận thông báo qua Email" },
                  ].map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-4 cursor-pointer"
                    >
                      <span className="text-sm font-medium">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(notifs[item.key as keyof typeof notifs])}
                        onChange={(e) => {
                          const next = { ...notifs, [item.key]: e.target.checked };
                          setNotifs(next);
                          saveSettings({ notifications: next });
                        }}
                      />
                    </label>
                  ))}
                </div>
              </div>
            ) : null}

            {section === "security" ? (
              <div className="space-y-6">
                <h2 className="font-serif-heading text-2xl font-bold">Bảo mật &amp; Phiên đăng nhập</h2>

                <div className="rounded-xl border border-[var(--border-subtle)] p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      {iosBioEligible ? (
                        <ScanFace className="h-5 w-5 text-[#10083F] dark:text-[#F8C9D0] mt-0.5 shrink-0" />
                      ) : (
                        <KeyRound className="h-5 w-5 text-[#10083F] dark:text-[#F8C9D0] mt-0.5 shrink-0" />
                      )}
                      <div>
                        <div className="text-sm font-bold">
                          {iosBioEligible
                            ? "Face ID / Touch ID (iPhone / iPad PWA)"
                            : "Passkey / Sinh trắc học thiết bị"}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] leading-relaxed mt-0.5">
                          {iosBioEligible
                            ? "Dùng Face ID / Touch ID để đăng nhập và xác thực 2 lớp cùng mã PIN 6 số khi đặt bánh."
                            : passkeySupported
                              ? "Thêm Passkey để đăng nhập một chạm trên thiết bị này. Trên iPhone/iPad PWA sẽ tự bật Face ID / Touch ID."
                              : "Trình duyệt hiện tại chưa bật Passkey phần cứng."}
                        </div>
                      </div>
                    </div>

                    {passkeySupported ? (
                      <Button
                        size="sm"
                        variant={passkeys.length > 0 ? "outline" : "primary"}
                        loading={bioBusy}
                        onClick={async () => {
                          setBioBusy(true);
                          try {
                            const res = await enrollPasskey();
                            if (!res.ok) {
                              toast(res.error || "Không thể thêm Passkey.", "error");
                              return;
                            }
                            await refreshUser();
                            loadPasskeys();
                            toast(res.message || "Đã thêm Passkey thành công!", "success");
                          } finally {
                            setBioBusy(false);
                          }
                        }}
                      >
                        {passkeys.length > 0
                          ? "Thêm Passkey mới"
                          : iosBioEligible
                            ? "Bật Face ID / Touch ID"
                            : "Thêm Passkey"}
                      </Button>
                    ) : (
                      <StatusBadge label="Chưa hỗ trợ trên trình duyệt" tone="neutral" />
                    )}
                  </div>

                  {passkeys.length > 0 ? (
                    <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                      {passkeys.map((pk) => (
                        <div
                          key={pk.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[var(--surface-muted)]/60 px-3 py-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[var(--text-primary)]">
                              {pk.deviceLabel || "Passkey thiết bị"}
                            </div>
                            <div className="text-[var(--text-muted)]">
                              Thêm ngày {formatDateVi(pk.createdAt)}
                              {pk.lastUsedAt ? ` · Dùng gần nhất ${formatDateVi(pk.lastUsedAt)}` : ""}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const r = await fetch("/api/auth/webauthn/credentials", {
                                method: "DELETE",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: pk.id }),
                              });
                              if (r.ok) {
                                toast("Đã xóa Passkey.", "info");
                                loadPasskeys();
                                await refreshUser();
                              }
                            }}
                            aria-label="Xóa Passkey này"
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                {/* 6-digit Order PIN card */}
                <div className="rounded-xl border border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Lock className="h-5 w-5 text-[#10083F] dark:text-[#F8C9D0] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-bold">Mã PIN đặt hàng 6 số</div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {user?.hasOrderPin
                          ? "Đã thiết lập mã PIN bảo vệ đơn hàng. Nhập sai quá 5 lần sẽ tự khóa 15 phút."
                          : "Bạn chưa thiết lập mã PIN 6 số để đặt bánh."}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge
                      label={user?.hasOrderPin ? "Đã bật" : "Chưa bật"}
                      tone={user?.hasOrderPin ? "success" : "warn"}
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCurrentPinForChange(null);
                        setPinModalOpen(true);
                      }}
                    >
                      {user?.hasOrderPin ? "Đổi mã PIN" : "Tạo mã PIN"}
                    </Button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">Phiên đăng nhập đang hoạt động ({sessions.length})</h3>
                    {sessions.length > 1 ? (
                      <Button variant="outline" size="sm" onClick={handleLogoutOthers}>
                        Đăng xuất các phiên khác
                      </Button>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">
                            {s.userAgent || "Trình duyệt web"} {s.isCurrent ? "(Phiên hiện tại)" : ""}
                          </div>
                          <div className="text-[var(--text-muted)]">
                            IP: {s.ipAddress || "—"} · Tạo lúc {formatDateVi(s.createdAt)}
                          </div>
                        </div>
                        {s.isCurrent ? <StatusBadge label="Hiện tại" tone="success" /> : null}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <Button variant="danger" onClick={handleLogout}>
                    <LogOut className="h-4 w-4" />
                    Đăng xuất khỏi thiết bị này
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <Modal
        open={pinModalOpen}
        onClose={() => {
          setPinModalOpen(false);
          setCurrentPinForChange(null);
        }}
        title={user?.hasOrderPin ? "Đổi mã PIN đặt hàng 6 số" : "Tạo mã PIN đặt hàng 6 số"}
        centerTitle
      >
        <SensitivePrivacyGuard
          active={pinModalOpen}
          label="Khu vực nhập mã PIN đang được che đen bảo mật."
        >
          {user?.hasOrderPin && !currentPinForChange ? (
            <PinKeypad
              mode="verify"
              title="Nhập mã PIN hiện tại (6 số)"
              onVerifyPin={async (entered) => {
                setCurrentPinForChange(entered);
                return { ok: true };
              }}
            />
          ) : (
            <PinKeypad
              mode="setup"
              title={user?.hasOrderPin ? "Tạo mã PIN 6 số mới" : "Tạo mã PIN 6 số"}
              onCompleteSetup={async (newPin) => {
                const res = await fetch("/api/account/pin", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    orderPin: newPin,
                    currentPin: currentPinForChange || undefined,
                  }),
                });
                const d = await res.json();
                if (!res.ok) {
                  toast(d.error || "Không thể cập nhật mã PIN.", "error");
                  setCurrentPinForChange(null);
                  return;
                }
                await refreshUser();
                setPinModalOpen(false);
                setCurrentPinForChange(null);
                toast(d.message || "Đã lưu mã PIN 6 số!", "success");
              }}
            />
          )}
        </SensitivePrivacyGuard>
      </Modal>
    </div>
  );
}
