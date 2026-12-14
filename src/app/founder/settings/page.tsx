"use client";

import React, { useEffect, useState } from "react";
import { Mail, Upload } from "lucide-react";
import { Button, Card, Input, Skeleton, StatusBadge } from "@/components/ui/primitives";
import { useApp } from "@/components/providers/AppProviders";

interface StoreCfg {
  storeName?: string;
  slogan?: string;
  phone?: string;
  email?: string;
  address?: string | null;
  logoUrl?: string | null;
  vatPercent?: number | string;
  cancellationFeeVnd?: number | string;
  welcomeVoucherDays?: number | string;
  slaCompensationDays?: number | string;
  pointsPer10kVnd?: number | string;
}

interface DeliveryCfg {
  cutoffTime?: string;
  nextDayStartTime?: string;
  baseShippingFeeVnd?: number | string;
  surchargeVnd?: number | string;
  slaGraceMinutes?: number | string;
}

interface VietQrCfg {
  provider?: string;
  bankBin?: string;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumberMasked?: string;
  isBankConfigured?: boolean;
  isVietQrApiConfigured?: boolean;
  webhookUrl?: string;
  webhookSecretConfigured?: boolean;
}

interface IntegrationsCfg {
  appOrigin?: string;
  googleOAuthConfigured?: boolean;
  googleRedirectUri?: string;
  smtpConfigured?: boolean;
  smtpHost?: string;
  smtpPort?: number;
  smtpUserMasked?: string;
  isZohoMail?: boolean;
  vapidConfigured?: boolean;
}

export default function FounderSettingsPage() {
  const { toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [store, setStore] = useState<StoreCfg>({});
  const [delivery, setDelivery] = useState<DeliveryCfg>({});
  const [vietqr, setVietqr] = useState<VietQrCfg>({});
  const [integrations, setIntegrations] = useState<IntegrationsCfg>({});
  const [testingEmail, setTestingEmail] = useState(false);

  const load = () => {
    fetch("/api/founder/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setStore(d.store || {});
        setDelivery(d.delivery || {});
        setVietqr(d.vietqr || {});
        setIntegrations(d.integrations || {});
      })
      .finally(() => setLoading(false));
  };

  const handleTestZohoEmail = async () => {
    setTestingEmail(true);
    try {
      const res = await fetch("/api/founder/settings/test-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const d = await res.json();
      if (res.ok) {
        toast(`Đã gửi email kiểm tra thành công tới ${d.toEmail}`, "success");
      } else {
        toast(d.error || "Không thể gửi email kiểm tra.", "error");
      }
    } finally {
      setTestingEmail(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/founder/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeName: store.storeName,
          slogan: store.slogan,
          phone: store.phone,
          email: store.email,
          address: store.address,
          vatPercent: Number(store.vatPercent || 0),
          cancellationFeeVnd: Number(store.cancellationFeeVnd || 0),
          welcomeVoucherDays: Number(store.welcomeVoucherDays || 30),
          slaCompensationDays: Number(store.slaCompensationDays || 30),
          pointsPer10kVnd: Number(store.pointsPer10kVnd || 1),
          cutoffTime: delivery.cutoffTime,
          nextDayStartTime: delivery.nextDayStartTime,
          baseShippingFeeVnd: Number(delivery.baseShippingFeeVnd || 0),
          surchargeVnd: Number(delivery.surchargeVnd || 0),
          slaGraceMinutes: Number(delivery.slaGraceMinutes || 30),
        }),
      });
      const d = await res.json();
      toast(d.message || d.error, res.ok ? "success" : "error");
    } finally {
      setSaving(false);
    }
  };

  const uploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/founder/settings/logo", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok) {
      toast("Đã cập nhật logo chính thức Bếp Bánh Cô Tiên.", "success");
      load();
    } else {
      toast(d.error || "Tải logo thất bại.", "error");
    }
  };

  if (loading) return <Skeleton className="h-[520px] w-full" />;

  return (
    <form onSubmit={saveAll} className="space-y-6 max-w-4xl">
      <h1 className="font-serif-heading text-3xl font-bold">Cấu hình cửa hàng &amp; Quy tắc kinh doanh</h1>

      <Card className="p-6 space-y-4">
        <h2 className="font-serif-heading text-xl font-bold">Logo chính thức &amp; Thương hiệu</h2>
        <div className="flex flex-wrap items-center gap-4">
          {store.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={store.logoUrl} alt="Logo Bếp Bánh Cô Tiên" className="h-14 w-auto object-contain rounded-lg border p-1 bg-white" />
          ) : (
            <span className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Chưa có file logo gốc — đang dùng chữ thương hiệu mặc định.
            </span>
          )}
          <label className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#10083F] px-4 text-xs font-bold text-white cursor-pointer">
            <Upload className="h-4 w-4" /> Tải lên logo gốc
            <input type="file" accept="image/png,image/webp,image/jpeg" className="hidden" onChange={uploadLogo} />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <Input label="Tên cửa hàng" value={store.storeName || ""} onChange={(e) => setStore({ ...store, storeName: e.target.value })} />
          <Input label="Slogan" value={store.slogan || ""} onChange={(e) => setStore({ ...store, slogan: e.target.value })} />
          <Input label="Số điện thoại / Zalo" value={store.phone || ""} onChange={(e) => setStore({ ...store, phone: e.target.value })} />
          <Input label="Email" value={store.email || ""} onChange={(e) => setStore({ ...store, email: e.target.value })} />
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-serif-heading text-xl font-bold">Phí giao hàng, VAT, Cutoff &amp; SLA</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input label="Phí giao hàng cơ bản (đ)" type="number" value={delivery.baseShippingFeeVnd ?? 25000} onChange={(e) => setDelivery({ ...delivery, baseShippingFeeVnd: e.target.value })} />
          <Input label="Phụ phí giao hàng (đ)" type="number" value={delivery.surchargeVnd ?? 0} onChange={(e) => setDelivery({ ...delivery, surchargeVnd: e.target.value })} />
          <Input label="VAT (%)" type="number" value={store.vatPercent ?? 0} onChange={(e) => setStore({ ...store, vatPercent: e.target.value })} />
          <Input label="Phí hủy đơn (đ)" type="number" value={store.cancellationFeeVnd ?? 0} onChange={(e) => setStore({ ...store, cancellationFeeVnd: e.target.value })} />
          <Input label="Giờ cutoff (HH:mm)" value={delivery.cutoffTime || "15:00"} onChange={(e) => setDelivery({ ...delivery, cutoffTime: e.target.value })} />
          <Input label="Giao từ hôm sau (HH:mm)" value={delivery.nextDayStartTime || "14:00"} onChange={(e) => setDelivery({ ...delivery, nextDayStartTime: e.target.value })} />
          <Input label="Hạn voucher chào mừng (ngày)" type="number" value={store.welcomeVoucherDays ?? 30} onChange={(e) => setStore({ ...store, welcomeVoucherDays: e.target.value })} />
          <Input label="Hạn voucher SLA (ngày)" type="number" value={store.slaCompensationDays ?? 30} onChange={(e) => setStore({ ...store, slaCompensationDays: e.target.value })} />
          <Input label="Điểm thưởng / 10.000đ" type="number" value={store.pointsPer10kVnd ?? 1} onChange={(e) => setStore({ ...store, pointsPer10kVnd: e.target.value })} />
        </div>
      </Card>

      <Card className="p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-heading text-xl font-bold">VietQR API &amp; Tự động xác nhận đơn</h2>
          <StatusBadge
            label={
              vietqr.isVietQrApiConfigured
                ? "VietQR API v2 đã bật"
                : vietqr.isBankConfigured
                ? "NAPAS EMVCo QR đã bật"
                : "Chưa cấu hình tài khoản ngân hàng"
            }
            tone={vietqr.isBankConfigured ? "success" : "warn"}
          />
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Quét mã VietQR tự điền sẵn số tiền và nội dung chuyển khoản. Khi webhook ngân hàng xác minh
          nhận đủ tiền, đơn hàng tự động chuyển sang bước <strong>Đã xác nhận</strong>.
        </p>
        <div className="text-sm space-y-1.5 pt-1">
          <div>Chế độ QR: <strong>{vietqr.provider}</strong></div>
          <div>Ngân hàng: <strong>{vietqr.bankName}</strong> ({vietqr.bankBin})</div>
          <div>Chủ tài khoản: <strong>{vietqr.bankAccountName}</strong></div>
          <div>Số tài khoản: <strong>{vietqr.bankAccountNumberMasked}</strong></div>
          <div className="text-xs text-[var(--text-secondary)]">
            Webhook URL: <code className="font-mono">{vietqr.webhookUrl}</code>
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h2 className="font-serif-heading text-xl font-bold">Kết nối Google OAuth, Zoho Mail &amp; PWA Push</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">Google OAuth 2.0 (PKCE)</span>
              <StatusBadge
                label={integrations.googleOAuthConfigured ? "Đã cấu hình" : "Chưa cấu hình"}
                tone={integrations.googleOAuthConfigured ? "success" : "warn"}
              />
            </div>
            <p className="text-[var(--text-secondary)]">
              Authorized Redirect URI hiện tại (không cần domain riêng vẫn dùng được):
            </p>
            <code className="block rounded-lg bg-[var(--surface-muted)] px-2.5 py-1.5 font-mono break-all">
              {integrations.googleRedirectUri}
            </code>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">Zoho Mail SMTP</span>
              <StatusBadge
                label={integrations.smtpConfigured ? "Đã cấu hình" : "Chưa cấu hình"}
                tone={integrations.smtpConfigured ? "success" : "warn"}
              />
            </div>
            <div className="text-[var(--text-secondary)] space-y-0.5">
              <div>Máy chủ: <code>{integrations.smtpHost}:{integrations.smtpPort}</code></div>
              <div>Tài khoản gửi: <code>{integrations.smtpUserMasked}</code></div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={testingEmail}
              disabled={!integrations.smtpConfigured}
              onClick={handleTestZohoEmail}
            >
              <Mail className="h-3.5 w-3.5" /> Gửi email kiểm tra Zoho Mail
            </Button>
          </div>
        </div>
      </Card>

      <Button type="submit" size="lg" loading={saving}>
        Lưu toàn bộ cấu hình
      </Button>
    </form>
  );
}
