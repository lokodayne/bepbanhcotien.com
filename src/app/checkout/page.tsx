"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QrCode, ShieldCheck, Tag } from "lucide-react";
import { Button, Card, Input, Select, Skeleton, Textarea } from "@/components/ui/primitives";
import { formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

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

export default function CheckoutPage() {
  const router = useRouter();
  const { user, authLoading, refreshCart, toast } = useApp();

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
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; title: string; estimatedDiscountVnd: number; discountType: string } | null>(null);
  const [myVouchers, setMyVouchers] = useState<Array<{ id: string; code: string; title: string; usable: boolean }>>([]);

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
    ])
      .then(([cartData, addrData, locData, polData, vData]) => {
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

        setMyVouchers((vData.vouchers || []).filter((v: { usable: boolean }) => v.usable));
      })
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  const applyVoucher = async (codeToTest?: string) => {
    const code = (codeToTest ?? voucherCode).trim().toUpperCase();
    if (!code) return;
    const res = await fetch("/api/vouchers/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotalVnd }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Mã voucher không hợp lệ.", "error");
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
  const totalVnd = Math.max(0, taxable + vatVnd);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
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
              paymentMethod: "VIETQR",
            };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Không thể tạo đơn hàng.", "error");
        return;
      }

      await refreshCart();
      toast(`Đặt hàng thành công: ${d.order.orderCode}`, "success");
      router.push(`/orders/${d.order.orderCode}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="font-serif-heading text-3xl font-bold">Giỏ hàng đang trống</h1>
        <Link href="/menu" className="inline-flex h-11 items-center rounded-full bg-[#10083F] px-6 text-sm font-semibold text-white">
          Chọn bánh ngay
        </Link>
      </div>
    );
  }

  const currentProvince = provinces.find((p) => p.name === province);

  return (
    <form onSubmit={handlePlaceOrder} className="mx-auto max-w-6xl px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="font-serif-heading text-4xl font-bold">Thanh toán đơn hàng</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Giá sản phẩm, phí giao hàng và ưu đãi được tính toán chính xác ở máy chủ.
        </p>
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
                  chính xác sẽ được tạo ngay sau khi bạn nhấn Đặt hàng.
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

            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex gap-2">
                <Input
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
                  <Button type="button" variant="secondary" onClick={() => applyVoucher()}>
                    <Tag className="h-4 w-4" /> Áp dụng
                  </Button>
                )}
              </div>
              {myVouchers.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {myVouchers.slice(0, 4).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => applyVoucher(v.code)}
                      className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-semibold hover:border-[#10083F] cursor-pointer"
                    >
                      {v.code}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="space-y-2 text-sm border-t border-[var(--border-subtle)] pt-3">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Tạm tính</span>
                <span className="tabular-nums">{formatVnd(subtotalVnd)}</span>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between text-[#4D571B] dark:text-[#D9E496]">
                  <span>Giảm giá voucher ({appliedVoucher?.code})</span>
                  <span className="tabular-nums">−{formatVnd(discount)}</span>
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
                  <span className="text-[var(--text-secondary)]">VAT ({vatPercent}%)</span>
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

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              <ShieldCheck className="h-4 w-4" />
              Đặt hàng &amp; Tạo mã VietQR
            </Button>
          </Card>
        </div>
      </div>
    </form>
  );
}
