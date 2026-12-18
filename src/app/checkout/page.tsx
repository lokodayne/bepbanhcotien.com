"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Coins, QrCode, ScanFace, ShieldCheck, Sparkles, Tag } from "lucide-react";
import { Button, Card, Input, Modal, Select, Skeleton, Textarea } from "@/components/ui/primitives";
import { formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";
import { CoinTicker } from "@/components/ux/CoinTicker";
import "@/components/ux/motion60.css";
import { CheckoutSteps } from "@/components/ux/CheckoutSteps";
import { SlideToConfirm } from "@/components/ux/SlideToConfirm";
import { PinKeypad, type PinVerifyResult } from "@/components/ux/PinKeypad";
import { SensitivePrivacyGuard } from "@/components/ux/SensitivePrivacyGuard";
import {
  authenticateIosPwaBiometric,
  enrollIosPwaBiometric,
  isIosPwaBiometricEligible,
} from "@/lib/pwa-biometric";
import {
  VoucherTicketCard,
  VoucherTicketSkeleton,
  type VoucherTicketData,
} from "@/components/ux/VoucherTicketCard";

interface AddressRow {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  ward: string;
  streetAddress: string;
  note: string | null;
  isDefault: boolean;
}

interface ProvinceRow {
  name: string;
  wards: string[];
}

interface CheckoutVoucherRow extends VoucherTicketData {
  usable: boolean;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, authLoading, refreshCart, refreshUser, toast } = useApp();
  const formRef = useRef<HTMLFormElement | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cartItems, setCartItems] = useState<Array<{ id: string; name: string; quantity: number; lineTotalVnd: number }>>([]);
  const [subtotalVnd, setSubtotalVnd] = useState(0);

  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("new");
  const [provinces, setProvinces] = useState<ProvinceRow[]>([]);

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [province, setProvince] = useState("TP. Hồ Chí Minh");
  const [ward, setWard] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [deliveryNote, setDeliveryNote] = useState("");

  const [selectableDates, setSelectableDates] = useState<string[]>([]);
  const [deliverySlots, setDeliverySlots] = useState<string[]>([]);
  const [requestedDeliveryDate, setRequestedDeliveryDate] = useState("");
  const [requestedDeliverySlot, setRequestedDeliverySlot] = useState("");
  const [baseShippingFeeVnd, setBaseShippingFeeVnd] = useState(25000);
  const [surchargeVnd, setSurchargeVnd] = useState(0);
  const [vatPercent, setVatPercent] = useState(0);

  const [voucherCode, setVoucherCode] = useState("");
  const [voucherError, setVoucherError] = useState(false);
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    title: string;
    estimatedDiscountVnd: number;
    discountType: string;
  } | null>(null);
  const [myVouchers, setMyVouchers] = useState<CheckoutVoucherRow[]>([]);
  const [useCoins, setUseCoins] = useState(false);
  const [activeEvents, setActiveEvents] = useState<
    Array<{ id: string; code: string; title: string; badgeText: string | null; discountPercent: number; minOrderVnd: number }>
  >([]);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [slideResetSignal, setSlideResetSignal] = useState(0);
  const [iosBioEligible, setIosBioEligible] = useState(false);
  const [biometricToken, setBiometricToken] = useState<string | null>(null);
  const [bioBusy, setBioBusy] = useState(false);

  useEffect(() => {
    void isIosPwaBiometricEligible().then(setIosBioEligible);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace("/login?next=/checkout");
      return;
    }

    Promise.all([
      fetch("/api/cart", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/addresses", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/locations/vietnam").then((r) => r.json()),
      fetch("/api/policies-config", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/vouchers", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/events", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([cartData, addrData, locData, polData, vData, evData]) => {
        setCartItems(cartData.items || []);
        setSubtotalVnd(cartData.subtotalVnd || 0);

        const addrs: AddressRow[] = addrData.addresses || [];
        setAddresses(addrs);
        if (addrs.length > 0) {
          const def = addrs.find((a) => a.isDefault) || addrs[0];
          setSelectedAddressId(def.id);
        }

        const provs: ProvinceRow[] = locData.provinces || [];
        setProvinces(provs);
        if (provs.length > 0) {
          setProvince(provs[0].name);
          setWard(provs[0].wards[0] || "");
        }

        const dates: string[] = polData.delivery?.selectableDates || [];
        const slots: string[] = polData.delivery?.deliverySlots || [];
        setSelectableDates(dates);
        setDeliverySlots(slots);
        setRequestedDeliveryDate(dates[0] || "");
        setRequestedDeliverySlot(slots[0] || "");
        setBaseShippingFeeVnd(polData.delivery?.baseShippingFeeVnd ?? 25000);
        setSurchargeVnd(polData.delivery?.surchargeVnd ?? 0);
        setVatPercent(polData.store?.vatPercent ?? 0);

        setMyVouchers((vData.vouchers || []).filter((v: CheckoutVoucherRow) => v.usable));
        setActiveEvents(evData.events || []);
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  const applyVoucher = async (codeToTest?: string) => {
    const code = (codeToTest ?? voucherCode).trim().toUpperCase();
    if (!code) return;
    setVoucherError(false);
    const res = await fetch("/api/vouchers/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotalVnd }),
    });
    const d = await res.json();
    if (!res.ok) {
      setVoucherError(true);
      window.setTimeout(() => setVoucherError(false), 500);
      toast(d.error || "Mã giảm giá không hợp lệ.", "error");
      return;
    }
    setVoucherCode(d.voucher.code);
    setAppliedVoucher(d.voucher);
    toast(`Đã áp dụng mã ${d.voucher.code}`, "success");
  };

  const discount = appliedVoucher?.estimatedDiscountVnd || 0;
  const effectiveShipping =
    appliedVoucher?.discountType === "FREE_SHIPPING"
      ? Math.max(0, baseShippingFeeVnd - discount)
      : baseShippingFeeVnd;
  const discountedSub =
    appliedVoucher?.discountType === "FREE_SHIPPING" ? subtotalVnd : Math.max(0, subtotalVnd - discount);
  const taxable = discountedSub + effectiveShipping + surchargeVnd;
  const vatVnd = vatPercent > 0 ? Math.round((taxable * vatPercent) / 100) : 0;

  const qualifyingEvents = activeEvents.filter((ev) => subtotalVnd >= ev.minOrderVnd);
  const bestEventDiscountPct = qualifyingEvents.reduce(
    (max, ev) => (ev.discountPercent > max ? ev.discountPercent : max),
    0
  );
  const eventDiscountVnd =
    bestEventDiscountPct > 0
      ? Math.min(subtotalVnd, Math.floor((subtotalVnd * bestEventDiscountPct) / 100))
      : 0;
  const totalBeforeCoins = Math.max(0, taxable + vatVnd - eventDiscountVnd);
  const availableCoins = user?.rewardPoints || 0;
  const coinsApplied = useCoins ? Math.min(availableCoins, totalBeforeCoins) : 0;
  const totalVnd = Math.max(0, totalBeforeCoins - coinsApplied);

  const validateBeforePin = (): boolean => {
    if (selectedAddressId === "new") {
      if (
        recipientName.trim().length < 2 ||
        recipientPhone.trim().length < 8 ||
        streetAddress.trim().length < 4
      ) {
        toast("Vui lòng nhập đầy đủ tên người nhận, số điện thoại và địa chỉ giao hàng.", "error");
        setSlideResetSignal((n) => n + 1);
        return false;
      }
    }
    if (!requestedDeliveryDate || !requestedDeliverySlot) {
      toast("Vui lòng chọn ngày và khung giờ giao hàng.", "error");
      setSlideResetSignal((n) => n + 1);
      return false;
    }
    return true;
  };

  const handleOpenPinModal = () => {
    if (!validateBeforePin()) return;
    setBiometricToken(null);
    setPinModalOpen(true);
  };

  const handleCheckoutBiometric = async () => {
    setBioBusy(true);
    try {
      const res = await authenticateIosPwaBiometric("ORDER");
      if (!res.ok || !res.biometricOrderToken) {
        toast(res.error || "Xác thực Face ID / Touch ID thất bại.", "error");
        return;
      }
      setBiometricToken(res.biometricOrderToken);
      toast("Đã xác thực Face ID / Touch ID! Nhập mã PIN 6 số để hoàn tất.", "success");
    } finally {
      setBioBusy(false);
    }
  };

  const handleEnrollBiometricHere = async () => {
    setBioBusy(true);
    try {
      const res = await enrollIosPwaBiometric();
      if (!res.ok) {
        toast(res.error || "Không thể bật Face ID / Touch ID.", "error");
        return;
      }
      await refreshUser();
      toast(res.message || "Đã bật Face ID / Touch ID thành công!", "success");
    } finally {
      setBioBusy(false);
    }
  };

  const submitOrderWithPin = async (orderPin: string): Promise<PinVerifyResult> => {
    setSubmitting(true);
    try {
      const payload =
        selectedAddressId !== "new"
          ? {
              addressId: selectedAddressId,
              deliveryNote,
              requestedDeliveryDate,
              requestedDeliverySlot,
              voucherCode: appliedVoucher?.code || undefined,
              useCoins,
              orderPin,
              biometricOrderToken: biometricToken || undefined,
              paymentMethod: "VIETQR",
            }
          : {
              recipientName,
              recipientPhone,
              province,
              ward,
              streetAddress,
              deliveryNote,
              requestedDeliveryDate,
              requestedDeliverySlot,
              voucherCode: appliedVoucher?.code || undefined,
              useCoins,
              orderPin,
              biometricOrderToken: biometricToken || undefined,
              paymentMethod: "VIETQR",
            };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        if (d.code === "INVALID_PIN" || d.code === "PIN_LOCKED") {
          return {
            ok: false,
            error: d.error,
            lockedUntil: d.details?.lockedUntil || null,
            attemptsUsed: d.details?.attemptsUsed,
            maxAttempts: d.details?.maxAttempts || 5,
          };
        }
        toast(d.error || "Không thể tạo đơn hàng.", "error");
        setPinModalOpen(false);
        setSlideResetSignal((n) => n + 1);
        return { ok: false, error: d.error };
      }

      await refreshCart();
      toast(`Đặt hàng thành công: ${d.order.orderCode}`, "success");
      window.setTimeout(() => {
        router.push(`/orders/${d.order.orderCode}?placed=1`);
      }, 650);
      return { ok: true };
    } finally {
      setSubmitting(false);
    }
  };

  const handleFirstTimePinSetup = async (newPin: string) => {
    const res = await fetch("/api/account/pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderPin: newPin }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Không thể lưu mã PIN.", "error");
      return;
    }
    await refreshUser();
    toast("Đã lưu mã PIN 6 số. Đang tạo đơn hàng...", "success");
    await submitOrderWithPin(newPin);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-14 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
          <div className="lg:col-span-5 space-y-4">
            <VoucherTicketSkeleton count={2} />
            <Skeleton className="h-64 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="font-serif-heading text-3xl font-bold">Giỏ hàng đang trống</h1>
        <Link
          href="/menu"
          className="inline-flex h-11 items-center rounded-full bg-[#10083F] px-6 text-sm font-semibold text-white"
        >
          Chọn bánh ngay
        </Link>
      </div>
    );
  }

  const currentProvince = provinces.find((p) => p.name === province);

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        handleOpenPinModal();
      }}
      className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8"
    >
      <div className="space-y-5">
        <CheckoutSteps
          currentStep={pinModalOpen ? 2 : 1}
          onSelectStep={(step) => {
            if (step === 0) router.push("/cart");
          }}
        />
        <div>
          <h1 className="font-serif-heading text-3xl sm:text-4xl font-bold">Thanh toán đơn hàng</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Giá sản phẩm, phí giao hàng và ưu đãi được tính toán chính xác ở máy chủ.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 space-y-4">
            <h2 className="font-serif-heading text-2xl font-bold">1. Thông tin nhận hàng</h2>
            {addresses.length > 0 ? (
              <div className="space-y-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition ${
                      selectedAddressId === addr.id
                        ? "border-[#10083F] bg-[#F6DDE0]/25"
                        : "border-[var(--border-subtle)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1"
                    />
                    <div className="text-sm">
                      <div className="font-bold">
                        {addr.recipientName} · {addr.phone}
                      </div>
                      <div className="text-[var(--text-secondary)]">
                        {addr.streetAddress}, {addr.ward}, {addr.province}
                      </div>
                    </div>
                  </label>
                ))}
                <label className="flex items-center gap-2 text-sm font-semibold pt-1 cursor-pointer">
                  <input
                    type="radio"
                    name="address"
                    checked={selectedAddressId === "new"}
                    onChange={() => setSelectedAddressId("new")}
                  />
                  Giao tới địa chỉ khác
                </label>
              </div>
            ) : null}

            {selectedAddressId === "new" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <Input
                  label="Tên người nhận"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  required
                />
                <Input
                  label="Số điện thoại"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  required
                />
                <Select
                  label="Tỉnh / Thành phố"
                  value={province}
                  onChange={(e) => {
                    const nextProv = e.target.value;
                    setProvince(nextProv);
                    const found = provinces.find((p) => p.name === nextProv);
                    setWard(found?.wards[0] || "");
                  }}
                >
                  {provinces.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name}
                    </option>
                  ))}
                </Select>
                <Select label="Phường / Xã" value={ward} onChange={(e) => setWard(e.target.value)}>
                  {(currentProvince?.wards || []).map((w) => (
                    <option key={w} value={w}>
                      {w}
                    </option>
                  ))}
                </Select>
                <div className="sm:col-span-2">
                  <Input
                    label="Địa chỉ chi tiết (Số nhà, tên đường)"
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    required
                  />
                </div>
              </div>
            ) : null}

            <Textarea
              label="Ghi chú giao hàng (tùy chọn)"
              value={deliveryNote}
              onChange={(e) => setDeliveryNote(e.target.value)}
              rows={2}
              placeholder="Ví dụ: Giao trước cổng, gọi điện khi tới..."
            />
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="font-display text-xl font-extrabold">2. Thời gian giao hàng</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Chọn ngày và khung giờ thuận tiện nhất để Bếp giao bánh tới bạn.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Ngày giao dự kiến"
                value={requestedDeliveryDate}
                onChange={(e) => setRequestedDeliveryDate(e.target.value)}
              >
                {selectableDates.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
              <Select
                label="Khung giờ giao"
                value={requestedDeliverySlot}
                onChange={(e) => setRequestedDeliverySlot(e.target.value)}
              >
                {deliverySlots.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </Card>

          <Card className="p-6 space-y-3 border-[#10083F]/25">
            <h2 className="font-serif-heading text-2xl font-bold">3. Phương thức thanh toán</h2>
            <div className="flex items-start gap-4 rounded-xl border-2 border-[#10083F] bg-[#F6DDE0]/20 p-4">
              <QrCode className="h-6 w-6 text-[#10083F] shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-sm text-[#10083F] dark:text-[#F8C9D0]">
                  VietQR — Chuyển khoản ngân hàng bằng mã QR
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Hệ thống chỉ hỗ trợ thanh toán qua VietQR. Mã QR cùng số tiền và nội dung chuyển khoản
                  chính xác sẽ được tạo ngay sau khi bạn xác thực mã PIN 6 số.
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-5">
            <h2 className="font-serif-heading text-2xl font-bold">Tóm tắt đơn hàng</h2>
            <ul className="divide-y divide-[var(--border-subtle)] text-sm">
              {cartItems.map((ci) => (
                <li key={ci.id} className="py-2.5 flex justify-between gap-2">
                  <span>
                    {ci.name} × <strong>{ci.quantity}</strong>
                  </span>
                  <span className="font-semibold tabular-nums">{formatVnd(ci.lineTotalVnd)}</span>
                </li>
              ))}
            </ul>

            <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className={`u445-row ${voucherError ? "is-err" : ""}`}>
                <input
                  type="text"
                  className="u445-in"
                  placeholder="Nhập mã giảm giá..."
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                />
                {appliedVoucher ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setAppliedVoucher(null);
                      setVoucherCode("");
                    }}
                  >
                    Bỏ mã
                  </Button>
                ) : (
                  <button
                    type="button"
                    className="u445-btn inline-flex items-center gap-1.5"
                    onClick={() => applyVoucher()}
                  >
                    <Tag className="h-3.5 w-3.5" /> Áp dụng
                  </button>
                )}
              </div>

              {myVouchers.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    Chạm vào thẻ ưu đãi để áp dụng ngay:
                  </p>
                  {myVouchers.slice(0, 3).map((v) => (
                    <VoucherTicketCard
                      key={v.id}
                      voucher={v}
                      applied={appliedVoucher?.code === v.code}
                      onSelect={(ticket) => applyVoucher(ticket.code)}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            {/* Active Shopping Events Banner */}
            {qualifyingEvents.length > 0 ? (
              <div className="rounded-2xl border border-[#C8D394] bg-[#EEF2DA]/60 dark:bg-[#232A18] p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3B4412] dark:text-[#D9E496]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Sự kiện đang áp dụng ({qualifyingEvents.length})
                </div>
                <div className="m60-stagger flex flex-wrap gap-1.5">
                  {qualifyingEvents.slice(0, 3).map((ev) => (
                    <span
                      key={ev.id}
                      className="inline-flex items-center rounded-full bg-white/90 dark:bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#10083F] dark:text-[#FAF6F8]"
                    >
                      {ev.title}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {/* TiênCoins Toggle (1 coin = 1đ, bật là dùng hết xu) */}
            <div className="rounded-2xl border border-[#EABAC2]/80 bg-[#FDF2F4]/70 dark:bg-[var(--surface-muted)] p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Coins
                  key={useCoins ? "on" : "off"}
                  className={`h-5 w-5 text-[#D97706] shrink-0 mt-0.5 ${useCoins ? "m60-coin-pop" : ""}`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[var(--text-primary)]">
                    Dùng TiênCoins (1 xu = 1đ)
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Hiện có <strong className="tabular-nums"><CoinTicker value={availableCoins} /> xu</strong>
                    {availableCoins > 0 ? " · Bật để dùng hết xu" : " · Điểm danh ở mục Điểm thưởng để nhận xu"}
                  </div>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={useCoins}
                aria-label="Bật tắt dùng toàn bộ TiênCoins"
                disabled={availableCoins <= 0}
                onClick={() => setUseCoins((v) => !v)}
                className={`m60-press-sm relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  useCoins ? "bg-[#119C72]" : "bg-[#D5CEDD] dark:bg-[#3A3352]"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-[280ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    useCoins ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="space-y-2 text-sm border-t border-[var(--border-subtle)] pt-3">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Tạm tính</span>
                <span className="tabular-nums">{formatVnd(subtotalVnd)}</span>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between text-[#119C72] font-semibold">
                  <span>Giảm giá ({appliedVoucher?.code})</span>
                  <span className="tabular-nums">−{formatVnd(discount)}</span>
                </div>
              ) : null}
              {eventDiscountVnd > 0 ? (
                <div className="flex justify-between text-[#119C72] font-semibold">
                  <span>Ưu đãi sự kiện ({bestEventDiscountPct}%)</span>
                  <span className="tabular-nums">−{formatVnd(eventDiscountVnd)}</span>
                </div>
              ) : null}
              {coinsApplied > 0 ? (
                <div className="flex justify-between text-[#D97706] font-bold">
                  <span>Dùng TiênCoins (<CoinTicker value={coinsApplied} /> xu)</span>
                  <span className="tabular-nums">−{formatVnd(coinsApplied)}</span>
                </div>
              ) : null}
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Phí giao hàng</span>
                <span className="tabular-nums">{formatVnd(effectiveShipping)}</span>
              </div>
              {surchargeVnd > 0 ? (
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Phụ phí giao hàng</span>
                  <span className="tabular-nums">{formatVnd(surchargeVnd)}</span>
                </div>
              ) : null}
              {vatVnd > 0 ? (
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Thuế GTGT ({vatPercent}%)</span>
                  <span className="tabular-nums">{formatVnd(vatVnd)}</span>
                </div>
              ) : null}
              <div className="border-t border-[var(--border-subtle)] pt-3 flex justify-between text-base font-bold">
                <span>Tổng thanh toán</span>
                <span className="text-lg text-[#10083F] dark:text-[#F8C9D0] tabular-nums">
                  {formatVnd(totalVnd)}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <SlideToConfirm
                label={`Trượt để đặt hàng (${formatVnd(totalVnd)})`}
                confirmedLabel="Đang mở xác thực mã PIN..."
                disabled={submitting}
                resetSignal={slideResetSignal}
                onConfirm={handleOpenPinModal}
              />
              <p className="text-center text-[11.5px] text-[var(--text-muted)] flex items-center justify-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#119C72]" />
                Cần nhập mã PIN 6 số để xác nhận đặt hàng an toàn
              </p>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={pinModalOpen}
        onClose={() => {
          if (submitting) return;
          setPinModalOpen(false);
          setBiometricToken(null);
          setSlideResetSignal((n) => n + 1);
        }}
        title={
          user?.hasOrderPin
            ? iosBioEligible && user?.hasBiometricPasskey && !biometricToken
              ? "Xác thực Face ID / Touch ID"
              : "Xác thực mã PIN đặt hàng"
            : "Tạo mã PIN 6 số lần đầu"
        }
        centerTitle
      >
        <SensitivePrivacyGuard
          active={pinModalOpen}
          label="Khu vực nhập mã PIN 6 số đang được che đen để chống chụp/quay màn hình."
        >
          <div className="space-y-4">
            <div className="rounded-xl bg-[var(--surface-muted)] px-4 py-2.5 text-center text-xs text-[var(--text-secondary)]">
              Tổng thanh toán VietQR:{" "}
              <strong className="text-[var(--text-primary)] tabular-nums">
                {formatVnd(totalVnd)}
              </strong>
            </div>

            {iosBioEligible && user?.hasBiometricPasskey && !biometricToken ? (
              <div className="space-y-3 py-3 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F6DDE0] text-[#10083F]">
                  <ScanFace className="h-8 w-8" />
                </div>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  Bước 1/2: Xác thực Face ID / Touch ID
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Xác thực sinh trắc học trên iPhone/iPad PWA trước khi nhập mã PIN 6 số đặt đơn.
                </p>
                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  loading={bioBusy}
                  onClick={handleCheckoutBiometric}
                >
                  <ScanFace className="h-4 w-4" />
                  Xác thực bằng Face ID / Touch ID
                </Button>
              </div>
            ) : user?.hasOrderPin ? (
              <div className="space-y-3">
                {biometricToken ? (
                  <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 px-3 py-2 text-center text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                    ✓ Đã xác thực Face ID / Touch ID — Bước 2/2: Nhập mã PIN 6 số
                  </p>
                ) : null}

                <PinKeypad
                  mode="verify"
                  lockedUntil={user.pinLockedUntil || null}
                  disabled={submitting}
                  onVerifyPin={submitOrderWithPin}
                />

                {iosBioEligible && !user?.hasBiometricPasskey ? (
                  <button
                    type="button"
                    disabled={bioBusy}
                    onClick={handleEnrollBiometricHere}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[#F6DDE0] hover:text-[#10083F] transition cursor-pointer"
                  >
                    <ScanFace className="h-4 w-4" />
                    {bioBusy ? "Đang bật..." : "Bật thêm Face ID / Touch ID cho thiết bị này"}
                  </button>
                ) : null}
              </div>
            ) : (
              <PinKeypad
                mode="setup"
                subtitle="Tài khoản của bạn chưa có mã PIN đặt hàng. Hãy tạo 6 chữ số để hoàn tất đơn ngay."
                disabled={submitting}
                onCompleteSetup={handleFirstTimePinSetup}
              />
            )}
          </div>
        </SensitivePrivacyGuard>
      </Modal>
    </form>
  );
}
