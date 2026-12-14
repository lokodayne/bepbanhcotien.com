"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button, Card, Input, Select, Skeleton, StatusBadge, Textarea } from "@/components/ui/primitives";
import { formatDateTimeVi, formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface FounderOrderDetail {
  id: string;
  orderCode: string;
  status: string;
  paymentStatus: string;
  totalVnd: number;
  requestedDeliveryDate: string;
  requestedDeliverySlot: string;
  createdAt: string;
  payment: { id: string; status: string; transferContent: string } | null;
  refunds: Array<{ id: string; status: string; amountVnd: number; reason: string }>;
  slaCompensation: { voucher?: { code: string } | null } | null;
}

export default function FounderOrderDetailPage() {
  const params = useParams<{ orderCode: string }>();
  const { toast, t } = useApp();
  const [order, setOrder] = useState<FounderOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const [etaDate, setEtaDate] = useState("");
  const [etaSlot, setEtaSlot] = useState("14:00 - 16:00");
  const [adminNote, setAdminNote] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [bankRef, setBankRef] = useState("");
  const [refundNote, setRefundNote] = useState("");
  const [slaType, setSlaType] = useState("PERCENT_15_MAX_45K");
  const [slaReason, setSlaReason] = useState("");

  const load = () => {
    fetch(`/api/orders/${params.orderCode}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.order) {
          setOrder(d.order);
          setEtaDate(String(d.order.requestedDeliveryDate).slice(0, 10));
          setEtaSlot(d.order.requestedDeliverySlot);
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.orderCode]);

  const postAction = async (url: string, body: unknown, msg: string) => {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json();
    if (!res.ok) {
      toast(d.error || "Thao tác thất bại.", "error");
      return;
    }
    toast(msg, "success");
    load();
  };

  if (loading || !order) return <Skeleton className="h-[520px] w-full" />;

  const nextStepMap: Record<string, { to: string; label: string } | undefined> = {
    CONFIRMED: { to: "PREPARING", label: "Chuyển sang Đang chuẩn bị" },
    PREPARING: { to: "READY_FOR_DELIVERY", label: "Chuyển sang Sẵn sàng giao" },
    READY_FOR_DELIVERY: { to: "OUT_FOR_DELIVERY", label: "Chuyển sang Đang giao" },
    OUT_FOR_DELIVERY: { to: "DELIVERED", label: "Đánh dấu Đã giao thành công" },
  };
  const nextStep = nextStepMap[order.status];

  return (
    <div className="space-y-6">
      <Link href="/founder/orders" className="inline-flex items-center gap-2 text-sm font-semibold hover:underline">
        <ArrowLeft className="h-4 w-4" /> Danh sách đơn hàng
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-heading text-3xl font-bold">{order.orderCode}</h1>
          <p className="text-xs text-[var(--text-muted)]">Đặt lúc {formatDateTimeVi(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge label={t.orderStatus[order.status as keyof typeof t.orderStatus] || order.status} tone="info" />
          <StatusBadge label={t.paymentStatus[order.paymentStatus as keyof typeof t.paymentStatus] || order.paymentStatus} tone={order.paymentStatus === "PAID" ? "success" : "warn"} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h2 className="font-serif-heading text-xl font-bold">Xử lý trạng thái đơn hàng</h2>

          {order.status === "PENDING_CONFIRMATION" ? (
            <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
              <div className="grid grid-cols-2 gap-3">
                <Input label="Ngày giao dự kiến" type="date" value={etaDate} onChange={(e) => setEtaDate(e.target.value)} />
                <Input label="Khung giờ dự kiến" value={etaSlot} onChange={(e) => setEtaSlot(e.target.value)} />
              </div>
              <Input label="Ghi chú nội bộ / cho khách" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
              <Button
                onClick={() =>
                  postAction(
                    `/api/founder/orders/${order.orderCode}/confirm`,
                    { estimatedDeliveryDate: etaDate, estimatedDeliverySlot: etaSlot, adminNote },
                    "Đã xác nhận đơn hàng"
                  )
                }
              >
                Xác nhận đơn hàng
              </Button>
            </div>
          ) : null}

          {nextStep ? (
            <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
              <Input label="Ghi chú tiến trình" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
              <Button
                onClick={() =>
                  postAction(
                    `/api/founder/orders/${order.orderCode}/transition`,
                    { toStatus: nextStep.to, note: adminNote },
                    "Đã cập nhật tiến trình đơn"
                  )
                }
              >
                {nextStep.label}
              </Button>
            </div>
          ) : null}

          {order.status === "PENDING_CONFIRMATION" || order.status === "CONFIRMED" ? (
            <div className="space-y-3">
              <Textarea
                label="Từ chối đơn (bắt buộc nhập lý do)"
                rows={2}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              <Button
                variant="danger"
                onClick={() =>
                  postAction(
                    `/api/founder/orders/${order.orderCode}/reject`,
                    { reason: rejectReason },
                    "Đã từ chối đơn hàng"
                  )
                }
              >
                Từ chối đơn hàng
              </Button>
            </div>
          ) : null}
        </Card>

        <Card className="p-6 space-y-4">
          <h2 className="font-serif-heading text-xl font-bold">Đối soát VietQR &amp; Hoàn tiền / SLA</h2>
          <div className="text-sm space-y-1">
            <div>Tổng tiền: <strong className="tabular-nums">{formatVnd(order.totalVnd)}</strong></div>
            <div>Nội dung CK: <strong className="font-mono">{order.payment?.transferContent}</strong></div>
            <div>Trạng thái thanh toán: <strong>{order.paymentStatus}</strong></div>
          </div>

          {order.payment && order.payment.status !== "PAID" && order.payment.status !== "REFUND_PENDING" && order.payment.status !== "REFUNDED" ? (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
              <Input
                label="Mã giao dịch ngân hàng thực tế (Bank Ref)"
                value={bankRef}
                onChange={(e) => setBankRef(e.target.value)}
                placeholder="VD: FT2634819201"
              />
              <Button
                onClick={() =>
                  postAction(
                    `/api/founder/payments/${order.payment?.id}/verify`,
                    { bankRef },
                    "Đã xác nhận thanh toán VietQR"
                  )
                }
              >
                Xác nhận đã nhận tiền VietQR
              </Button>
            </div>
          ) : null}

          {order.refunds?.filter((r: { status: string }) => r.status === "PENDING").map((r: { id: string; amountVnd: number; reason: string }) => (
            <div key={r.id} className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
              <div className="text-xs font-bold text-amber-800">
                Yêu cầu hoàn tiền: {formatVnd(r.amountVnd)} ({r.reason})
              </div>
              <Input
                label="Ghi chú giao dịch chuyển khoản hoàn tiền thực tế"
                value={refundNote}
                onChange={(e) => setRefundNote(e.target.value)}
              />
              <Button
                variant="secondary"
                onClick={() =>
                  postAction(`/api/founder/refunds/${r.id}/complete`, { note: refundNote }, "Đã hoàn tất hoàn tiền")
                }
              >
                Xác nhận đã chuyển khoản hoàn tiền
              </Button>
            </div>
          ))}

          {!order.slaCompensation ? (
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
              <div className="text-sm font-bold">Cấp voucher bồi thường SLA (nếu giao trễ do lỗi cửa hàng)</div>
              <Select value={slaType} onChange={(e) => setSlaType(e.target.value)}>
                <option value="PERCENT_15_MAX_45K">Giảm 15%, tối đa 45.000đ</option>
                <option value="FREE_SHIPPING">Miễn phí giao hàng</option>
              </Select>
              <Input
                placeholder="Nguyên nhân giao trễ..."
                value={slaReason}
                onChange={(e) => setSlaReason(e.target.value)}
              />
              <Button
                variant="outline"
                onClick={() =>
                  postAction(
                    `/api/founder/orders/${order.orderCode}/sla-compensation`,
                    { type: slaType, reason: slaReason },
                    "Đã cấp voucher bồi thường SLA"
                  )
                }
              >
                Cấp voucher bồi thường (1 lần)
              </Button>
            </div>
          ) : (
            <div className="rounded-xl bg-[#EEF2DA] p-3 text-xs text-[#353D10]">
              Đã cấp voucher bồi thường SLA: <strong>{order.slaCompensation.voucher?.code}</strong>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
