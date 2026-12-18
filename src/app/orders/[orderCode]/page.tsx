"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Copy,
  Printer,
  QrCode,
  Star,
} from "lucide-react";
import { ExpandableBreadcrumb } from "@/components/ux/ExpandableBreadcrumb";
import { SlideToConfirm } from "@/components/ux/SlideToConfirm";
import { SuccessSeal } from "@/components/ux/SuccessSeal";
import "@/components/ux/motion60.css";
import {
  Button,
  Card,
  ConfirmationDialog,
  Modal,
  Select,
  Skeleton,
  StatusBadge,
  Textarea,
} from "@/components/ui/primitives";
import { SupportDialog } from "@/components/ui/SupportDialog";
import { formatDateTimeVi, formatDateVi, formatVnd } from "@/lib/utils";
import { useApp } from "@/components/providers/AppProviders";

interface OrderDetailData {
  id: string;
  orderCode: string;
  status: string;
  paymentStatus: string;
  recipientName: string;
  recipientPhone: string;
  province: string;
  ward: string;
  streetAddress: string;
  deliveryNote: string | null;
  requestedDeliveryDate: string;
  requestedDeliverySlot: string;
  estimatedDeliveryDate: string | null;
  estimatedDeliverySlot: string | null;
  subtotalVnd: number;
  voucherDiscountVnd: number;
  coinsUsed?: number;
  coinDiscountVnd?: number;
  shippingFeeVnd: number;
  surchargeVnd: number;
  vatVnd: number;
  totalVnd: number;
  voucherCodeSnapshot: string | null;
  cancellationReason: string | null;
  rejectionReason: string | null;
  canCancel: boolean;
  createdAt: string;
  items: Array<{
    id: string;
    productId: string;
    productNameSnapshot: string;
    productSlugSnapshot: string;
    unitPriceVndSnapshot: number;
    quantity: number;
    lineTotalVnd: number;
    imageUrlSnapshot: string | null;
  }>;
  payment: {
    id: string;
    method: string;
    status: string;
    amountVnd: number;
    bankName: string;
    bankAccountNumber: string;
    bankAccountName: string;
    transferContent: string;
    isBankConfigured?: boolean;
    qrSource?: string;
    qrDataUrl: string | null;
    verifiedAt: string | null;
    verifiedBankRef: string | null;
    createdAt: string;
  } | null;
  feedback: { rating: number; comment: string; createdAt: string } | null;
  issueReports: Array<{
    id: string;
    category: string;
    description: string;
    status: string;
    resolutionNote: string | null;
    createdAt: string;
  }>;
}

const PROGRESS_STEPS = [
  { key: "PENDING_CONFIRMATION", label: "Đã tiếp nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "PREPARING", label: "Đang chuẩn bị" },
  { key: "READY_FOR_DELIVERY", label: "Sẵn sàng giao" },
  { key: "OUT_FOR_DELIVERY", label: "Đang giao" },
  { key: "DELIVERED", label: "Đã giao" },
];

export default function OrderDetailPage() {
  const params = useParams<{ orderCode: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const justPlaced = searchParams.get("placed") === "1";
  const { user, authLoading, t, refreshCart, toast } = useApp();

  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(false);

  const [supportOpen, setSupportOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelPreview, setCancelPreview] = useState<{
    cancellationFeeVnd: number;
    refundAmountVnd: number;
    refundStatusText: string;
  } | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const [issueCategory, setIssueCategory] = useState("WRONG_ITEM");
  const [issueDesc, setIssueDesc] = useState("");
  const [issueFile, setIssueFile] = useState<File | null>(null);
  const [submittingIssue, setSubmittingIssue] = useState(false);

  const loadOrder = async () => {
    const res = await fetch(`/api/orders/${params.orderCode}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setOrder(d.order);
      if (d.order?.feedback) {
        setRating(d.order.feedback.rating);
        setComment(d.order.feedback.comment);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(`/login?next=/orders/${params.orderCode}`);
      return;
    }
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user, params.orderCode]);

  const handleClaimTransfer = async () => {
    if (!order) return;
    setClaiming(true);
    try {
      const res = await fetch(`/api/orders/${order.orderCode}/payment-claim`, { method: "POST" });
      const d = await res.json();
      toast(d.message || "Đã gửi yêu cầu đối soát.", res.ok ? "info" : "error");
      await loadOrder();
    } finally {
      setClaiming(false);
    }
  };

  const openCancelDialog = async () => {
    if (!order) return;
    const res = await fetch(`/api/orders/${order.orderCode}/cancel-preview`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setCancelPreview(d);
      setCancelOpen(true);
    } else {
      const d = await res.json();
      toast(d.error || "Không thể hủy đơn lúc này.", "error");
    }
  };

  const handleConfirmCancel = async () => {
    if (!order || cancelReason.trim().length < 5) {
      toast("Vui lòng nhập lý do hủy đơn tối thiểu 5 ký tự.", "error");
      return;
    }
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.orderCode}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Không thể hủy đơn.", "error");
        return;
      }
      setCancelOpen(false);
      toast("Đã hủy đơn hàng.", "success");
      await loadOrder();
    } finally {
      setCancelling(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSubmittingFeedback(true);
    try {
      const res = await fetch(`/api/orders/${order.orderCode}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Gửi đánh giá thất bại.", "error");
        return;
      }
      setFeedbackOpen(false);
      toast("Cảm ơn bạn đã gửi đánh giá đơn hàng!", "success");
      await loadOrder();
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSubmittingIssue(true);
    try {
      const fd = new FormData();
      fd.append("category", issueCategory);
      fd.append("description", issueDesc);
      if (issueFile) fd.append("attachment", issueFile);

      const res = await fetch(`/api/orders/${order.orderCode}/issues`, {
        method: "POST",
        body: fd,
      });
      const d = await res.json();
      if (!res.ok) {
        toast(d.error || "Gửi báo cáo thất bại.", "error");
        return;
      }
      setIssueOpen(false);
      setIssueDesc("");
      setIssueFile(null);
      toast("Đã tạo yêu cầu hỗ trợ thành công.", "success");
      await loadOrder();
    } finally {
      setSubmittingIssue(false);
    }
  };

  const handleRebuy = async (productId: string, name: string) => {
    const res = await fetch("/api/cart/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    if (res.ok) {
      await refreshCart();
      toast(`Đã thêm "${name}" vào giỏ hàng`, "success");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1140px] px-4 py-10">
        <Skeleton className="h-[540px] w-full" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center space-y-4">
        <h1 className="font-serif-heading text-3xl font-bold">Không tìm thấy đơn hàng</h1>
        <Link href="/orders" className="text-sm font-semibold underline">
          Quay lại danh sách đơn hàng
        </Link>
      </div>
    );
  }

  const currentStepIdx = PROGRESS_STEPS.findIndex((s) => s.key === order.status);
  const isTerminalNegative = order.status === "REJECTED" || order.status === "CANCELLED";

  return (
    <div className="mx-auto max-w-[1140px] px-4 sm:px-6 py-10 pb-20">
      {justPlaced ? (
        <div className="no-print mb-6 flex items-center gap-4 rounded-[22px] border border-[#A2AD55] bg-[#EEF2DA] px-5 py-4 dark:bg-[#232A18]">
          <SuccessSeal size={58} tone="mint" />
          <div className="m60-arrive min-w-0">
            <p className="font-serif-heading text-xl font-bold text-[#353D10] dark:text-[#E5EEB5]">
              Đặt bánh thành công!
            </p>
            <p className="text-sm text-[#4D571B] dark:text-[#D9E496]">
              Bếp đã nhận đơn <strong>{order.orderCode}</strong>
              {(order.coinDiscountVnd || 0) > 0
                ? ` · đã dùng ${(order.coinsUsed || 0).toLocaleString("vi-VN")} TiênCoins giảm ${formatVnd(order.coinDiscountVnd || 0)}`
                : ""}
              . Quét mã VietQR bên dưới để thanh toán nhé.
            </p>
          </div>
        </div>
      ) : null}

      {/* Thistlewick Topbar + #415 Expandable Breadcrumb */}
      <div className="flex items-start justify-between gap-4 no-print">
        <ExpandableBreadcrumb
          items={[
            { label: "Trang chủ", href: "/" },
            { label: "Đơn hàng của tôi", href: "/orders" },
            { label: order.orderCode },
          ]}
        />
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold hover:bg-[var(--surface-muted)] cursor-pointer"
        >
          <Printer className="h-4 w-4" />
          In đơn hàng
        </button>
      </div>

      <p className="mt-4 text-sm text-[var(--text-muted)] tabular-nums leading-relaxed">
        Mã đơn <strong>{order.orderCode}</strong>
        <br />
        Đặt lúc {formatDateTimeVi(order.createdAt)}
      </p>

      {/* Thistlewick 2-column grid */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_352px] gap-8 items-start">
        {/* Main Card */}
        <section className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-[var(--shadow-card)] p-6 sm:p-8">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Trạng thái đơn hàng</h2>
          <p className="font-serif-heading text-4xl sm:text-[44px] leading-[1.08] tracking-tight mt-2 text-[#10083F] dark:text-[#F8C9D0]">
            {t.orderStatus[order.status as keyof typeof t.orderStatus] || order.status}
          </p>
          <p className="mt-2 text-sm text-[var(--text-secondary)] tabular-nums">
            {order.estimatedDeliveryDate
              ? `Dự kiến giao ${formatDateVi(order.estimatedDeliveryDate)} (${order.estimatedDeliverySlot})`
              : `Khung giờ yêu cầu: ${formatDateVi(order.requestedDeliveryDate)} (${order.requestedDeliverySlot})`}
          </p>

          {order.rejectionReason ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              <strong>Lý do từ chối:</strong> {order.rejectionReason}
            </div>
          ) : null}
          {order.cancellationReason ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1.5">
              <div>
                <strong>Lý do hủy đơn:</strong> {order.cancellationReason}
              </div>
              <div className="font-semibold">
                Muốn hoàn tiền vui lòng nhắn{" "}
                <a
                  href="https://zalo.me/0989223122"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold"
                >
                  0989223122 Zalo
                </a>{" "}
                và gửi màn hình chụp đến Zalo.
              </div>
            </div>
          ) : null}

          {/* 6-Step Progress Timeline */}
          {!isTerminalNegative ? (
            <div className="my-8 overflow-x-auto pb-2" role="group" aria-label="Tiến trình giao hàng">
              <div className="flex items-start min-w-[540px]">
                {PROGRESS_STEPS.map((step, idx) => {
                  const done = currentStepIdx >= idx;
                  const isCurrent = currentStepIdx === idx;
                  return (
                    <React.Fragment key={step.key}>
                      <div className="flex flex-col items-center w-20 shrink-0">
                        <span
                          className={`h-7 w-7 rounded-full border-2 flex items-center justify-center transition ${
                            isCurrent
                              ? "bg-[#A2AD55] border-[#A2AD55] text-white ring-4 ring-[#A2AD55]/20"
                              : done
                              ? "bg-white border-[#A2AD55] text-[#A2AD55]"
                              : "bg-[var(--surface-page)] border-[var(--border-strong)] text-transparent"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        </span>
                        <span className="mt-2 text-[11.5px] text-center font-medium text-[var(--text-secondary)] leading-tight">
                          {step.label}
                        </span>
                      </div>
                      {idx < PROGRESS_STEPS.length - 1 ? (
                        <div
                          className={`flex-1 h-[2px] mt-3.5 ${
                            currentStepIdx > idx ? "bg-[#A2AD55]" : "bg-[var(--border-subtle)]"
                          }`}
                        />
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* Delivery Details */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-t border-[var(--border-subtle)]">
            <div>
              <dt className="text-sm font-bold">Người nhận &amp; Địa chỉ</dt>
              <dd className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                <strong>{order.recipientName}</strong> · {order.recipientPhone}
                <br />
                {order.streetAddress}, {order.ward}, {order.province}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-bold">Ghi chú &amp; Lịch giao</dt>
              <dd className="mt-1.5 text-sm text-[var(--text-secondary)] leading-relaxed">
                {order.estimatedDeliveryDate
                  ? `${formatDateVi(order.estimatedDeliveryDate)} (${order.estimatedDeliverySlot})`
                  : `${formatDateVi(order.requestedDeliveryDate)} (${order.requestedDeliverySlot})`}
                <br />
                {order.deliveryNote || "Không có ghi chú thêm."}
              </dd>
            </div>
          </dl>

          {/* Items List */}
          <ul className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {order.items.map((item) => (
              <li key={item.id} className="py-5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="h-14 w-14 shrink-0 rounded-lg bg-[var(--surface-muted)] overflow-hidden flex items-center justify-center text-[11px] font-semibold">
                    {item.imageUrlSnapshot ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.imageUrlSnapshot} alt={item.productNameSnapshot} className="h-full w-full object-cover" />
                    ) : (
                      "Bánh"
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link href={`/menu/${item.productSlugSnapshot}`} className="text-sm font-bold hover:underline block">
                      {item.productNameSnapshot}
                    </Link>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
                      Số lượng: {item.quantity} · Đơn giá: {formatVnd(item.unitPriceVndSnapshot)}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <div className="text-sm font-bold tabular-nums">{formatVnd(item.lineTotalVnd)}</div>
                  <button
                    type="button"
                    onClick={() => handleRebuy(item.productId, item.productNameSnapshot)}
                    className="text-xs font-semibold underline hover:opacity-70 cursor-pointer no-print"
                  >
                    Đặt lại
                  </button>
                </div>
              </li>
            ))}
          </ul>

          {/* Feedback & Issue History if present */}
          {order.feedback ? (
            <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 p-4 text-sm">
              <div className="font-bold flex items-center gap-2">
                Đánh giá của bạn: {order.feedback.rating}/5 ★
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">{order.feedback.comment}</p>
            </div>
          ) : null}

          {order.issueReports.length > 0 ? (
            <div className="mt-4 space-y-2">
              <h3 className="text-sm font-bold">Lịch sử báo cáo vấn đề</h3>
              {order.issueReports.map((iss) => (
                <div key={iss.id} className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{iss.category}</span>
                    <StatusBadge label={iss.status} tone={iss.status === "RESOLVED" ? "success" : "warn"} />
                  </div>
                  <p className="text-[var(--text-secondary)]">{iss.description}</p>
                  {iss.resolutionNote ? <p className="text-[#4D571B]">Phản hồi từ Bếp: {iss.resolutionNote}</p> : null}
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {/* Thistlewick Aside */}
        <aside className="space-y-6">
          <div className="space-y-3">
            <div className="font-bold text-sm">Bếp Bánh Cô Tiên — Homemade Flavors</div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Cần hỗ trợ về đơn hàng <strong>{order.orderCode}</strong>? Bạn có thể nhắn tin, gọi
              trực tiếp hoặc gửi báo cáo vấn đề.
            </p>
            <Button variant="outline" className="w-full rounded-full" onClick={() => setSupportOpen(true)}>
              Liên hệ hỗ trợ (0989 223122)
            </Button>
            <div className="grid grid-cols-2 gap-2 no-print">
              <Button variant="secondary" size="sm" onClick={() => setFeedbackOpen(true)}>
                <Star className="h-3.5 w-3.5" /> Đánh giá
              </Button>
              <Button variant="outline" size="sm" onClick={() => setIssueOpen(true)}>
                <AlertTriangle className="h-3.5 w-3.5" /> Báo cáo vấn đề
              </Button>
            </div>
            {order.canCancel ? (
              <button
                type="button"
                onClick={openCancelDialog}
                className="w-full text-center text-xs font-semibold text-red-600 underline hover:opacity-75 pt-1 cursor-pointer no-print"
              >
                Hủy đơn hàng này
              </button>
            ) : null}
          </div>

          <hr className="border-t border-[var(--border-subtle)]" />

          <div>
            <h2 className="font-serif-heading text-xl font-bold mb-3">Chi tiết thanh toán</h2>
            <table className="w-full text-sm tabular-nums">
              <tbody className="divide-y divide-transparent">
                <tr>
                  <td className="py-1 text-[var(--text-secondary)]">Tạm tính</td>
                  <td className="py-1 text-right">{formatVnd(order.subtotalVnd)}</td>
                </tr>
                {order.voucherDiscountVnd > 0 ? (
                  <tr>
                    <td className="py-1 text-[#4D571B]">Voucher ({order.voucherCodeSnapshot || "Ưu đãi"})</td>
                    <td className="py-1 text-right text-[#4D571B]">−{formatVnd(order.voucherDiscountVnd)}</td>
                  </tr>
                ) : null}
                {(order.coinDiscountVnd || 0) > 0 ? (
                  <tr>
                    <td className="py-1 text-[#D97706] font-semibold">TiênCoins ({(order.coinsUsed || 0).toLocaleString("vi-VN")} xu)</td>
                    <td className="py-1 text-right text-[#D97706] font-semibold">−{formatVnd(order.coinDiscountVnd || 0)}</td>
                  </tr>
                ) : null}
                <tr>
                  <td className="py-1 text-[var(--text-secondary)]">Phí giao hàng</td>
                  <td className="py-1 text-right">{formatVnd(order.shippingFeeVnd)}</td>
                </tr>
                {order.surchargeVnd > 0 ? (
                  <tr>
                    <td className="py-1 text-[var(--text-secondary)]">Phụ phí</td>
                    <td className="py-1 text-right">{formatVnd(order.surchargeVnd)}</td>
                  </tr>
                ) : null}
                {order.vatVnd > 0 ? (
                  <tr>
                    <td className="py-1 text-[var(--text-secondary)]">VAT</td>
                    <td className="py-1 text-right">{formatVnd(order.vatVnd)}</td>
                  </tr>
                ) : null}
                <tr className="border-t border-[var(--border-subtle)] font-bold text-base">
                  <td className="pt-3">Tổng cộng</td>
                  <td className="pt-3 text-right">{formatVnd(order.totalVnd)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <hr className="border-t border-[var(--border-subtle)]" />

          {/* ONLY VietQR Payment Card */}
          <div className="space-y-3">
            <h2 className="font-serif-heading text-xl font-bold">Phương thức thanh toán</h2>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-bold">
                <QrCode className="h-4 w-4 text-[#10083F] dark:text-[#F8C9D0]" />
                VietQR — Chuyển khoản ngân hàng
              </span>
              <StatusBadge
                label={t.paymentStatus[(order.payment?.status || order.paymentStatus) as keyof typeof t.paymentStatus] || order.paymentStatus}
                tone={order.paymentStatus === "PAID" ? "success" : order.paymentStatus === "REFUNDED" ? "info" : "warn"}
              />
            </div>

            {order.payment ? (
              <Card className="p-4 space-y-3 text-xs">
                {order.payment.status !== "PAID" ? (
                  order.payment.qrDataUrl ? (
                    <div className="flex flex-col items-center space-y-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={order.payment.qrDataUrl}
                        alt={`Mã VietQR đơn ${order.orderCode}`}
                        className="h-52 w-52 rounded-xl border border-[var(--border-subtle)] bg-white p-1.5"
                      />
                      <p className="text-[11px] text-center text-[var(--text-secondary)] leading-relaxed">
                        Quét mã bằng app ngân hàng để tự điền sẵn số tiền &amp; nội dung. Nhận tiền
                        xong đơn tự động chuyển sang <strong>Đã xác nhận</strong>.
                      </p>
                    </div>
                  ) : (
                    <p className="rounded-lg bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800 p-2.5 text-[11px] text-amber-900 dark:text-amber-100 leading-relaxed">
                      Tài khoản ngân hàng VietQR chưa được cấu hình trong hệ thống. Vui lòng liên hệ
                      hotline/Zalo <strong>0989 223122</strong> hoặc hoàn tất cấu hình{" "}
                      <code>BANK_BIN</code> &amp; <code>BANK_ACCOUNT_NUMBER</code> trong{" "}
                      <code>.env</code>.
                    </p>
                  )
                ) : null}

                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Ngân hàng nhận</span>
                    <span className="font-semibold">{order.payment.bankName}</span>
                  </div>
                  {order.payment.bankAccountNumber ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--text-muted)]">Số tài khoản</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(order.payment!.bankAccountNumber);
                          toast("Đã sao chép số tài khoản", "success");
                        }}
                        className="inline-flex items-center gap-1 font-mono font-semibold text-[#10083F] dark:text-[#F8C9D0] cursor-pointer"
                      >
                        {order.payment.bankAccountNumber} <Copy className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}
                  {order.payment.bankAccountName ? (
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Chủ tài khoản</span>
                      <span className="font-semibold">{order.payment.bankAccountName}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Số tiền cần chuyển</span>
                    <span className="font-bold tabular-nums">{formatVnd(order.payment.amountVnd)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--text-muted)]">Nội dung CK</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(order.payment!.transferContent);
                        toast("Đã sao chép nội dung chuyển khoản", "success");
                      }}
                      className="inline-flex items-center gap-1 font-mono font-bold text-[#10083F] dark:text-[#F8C9D0] cursor-pointer"
                    >
                      {order.payment.transferContent} <Copy className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Thời gian tạo</span>
                    <span>{formatDateTimeVi(order.payment.createdAt)}</span>
                  </div>
                  {order.payment.verifiedBankRef ? (
                    <div className="flex justify-between text-[#4D571B]">
                      <span>Mã giao dịch</span>
                      <span className="font-mono font-bold">{order.payment.verifiedBankRef}</span>
                    </div>
                  ) : null}
                </div>

                {order.payment.status === "UNPAID" || order.payment.status === "PAYMENT_FAILED" ? (
                  <SlideToConfirm
                    label="Trượt để báo đã chuyển khoản"
                    confirmedLabel="Đã gửi yêu cầu đối soát"
                    disabled={claiming}
                    onConfirm={handleClaimTransfer}
                  />
                ) : order.payment.status === "AWAITING_VERIFICATION" ? (
                  <p className="rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-900 font-medium">
                    Đang chờ xác minh giao dịch thực tế từ ngân hàng. Trạng thái chỉ chuyển sang Đã
                    thanh toán sau khi đối soát thành công.
                  </p>
                ) : null}

                <div className="rounded-xl border border-[#EABAC2]/70 bg-[#FDF2F4] dark:bg-[var(--surface-muted)] p-3 text-[12px] text-[#10083F] dark:text-[#F8C9D0] leading-relaxed">
                  <strong>Hướng dẫn hoàn tiền:</strong> Muốn hoàn tiền vui lòng nhắn{" "}
                  <a
                    href="https://zalo.me/0989223122"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-extrabold"
                  >
                    0989223122 Zalo
                  </a>{" "}
                  và gửi màn hình chụp đến Zalo.
                </div>
              </Card>
            ) : null}
          </div>
        </aside>
      </div>

      {/* Exact Support Dialog */}
      <SupportDialog open={supportOpen} onClose={() => setSupportOpen(false)} />

      {/* Parley Reference Feedback Modal */}
      <Modal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} title="Đánh giá đơn hàng" centerTitle>
        <form onSubmit={handleFeedbackSubmit} className="space-y-5 text-center">
          <div className="flex justify-center gap-2" role="radiogroup" aria-label="Mức độ hài lòng">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRating(s)}
                aria-label={`${s} sao`}
                className="p-1 cursor-pointer transition-transform hover:scale-110"
              >
                <Star
                  className={`h-9 w-9 ${
                    s <= rating ? "fill-[#10083F] text-[#10083F] dark:fill-[#F8C9D0] dark:text-[#F8C9D0]" : "text-[var(--border-strong)]"
                  }`}
                />
              </button>
            ))}
          </div>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
            rows={4}
            placeholder="Chia sẻ cảm nhận của bạn về hương vị bánh và dịch vụ giao hàng..."
            className="border-2 border-[#10083F] focus:ring-4 focus:ring-[#F6DDE0]"
          />
          <Button type="submit" size="lg" className="w-full" loading={submittingFeedback}>
            Gửi đánh giá
          </Button>
        </form>
      </Modal>

      {/* Parley Reference Report Issue Modal */}
      <Modal open={issueOpen} onClose={() => setIssueOpen(false)} title="Báo cáo vấn đề đơn hàng">
        <form onSubmit={handleIssueSubmit} className="space-y-4">
          <Select
            label="Loại vấn đề"
            value={issueCategory}
            onChange={(e) => setIssueCategory(e.target.value)}
          >
            <option value="WRONG_ITEM">Sai sản phẩm</option>
            <option value="MISSING_ITEM">Thiếu sản phẩm</option>
            <option value="DEFECTIVE_PRODUCT">Sản phẩm bị lỗi</option>
            <option value="INCORRECT_ORDER">Đơn hàng không đúng</option>
            <option value="PAYMENT_ISSUE">Vấn đề thanh toán</option>
            <option value="DELIVERY_ISSUE">Vấn đề giao hàng</option>
            <option value="OTHER">Khác</option>
          </Select>

          <Textarea
            label="Nội dung phản hồi"
            required
            rows={4}
            value={issueDesc}
            onChange={(e) => setIssueDesc(e.target.value)}
            placeholder="Mô tả chi tiết vấn đề bạn gặp phải..."
          />

          <div>
            <label className="block text-sm font-semibold mb-1">Ảnh đính kèm (tùy chọn)</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setIssueFile(e.target.files?.[0] || null)}
              className="text-xs"
            />
          </div>

          <Button type="submit" size="lg" className="w-full" loading={submittingIssue}>
            Gửi báo cáo vấn đề
          </Button>
        </form>
      </Modal>

      {/* Cancel Order Confirmation */}
      <ConfirmationDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleConfirmCancel}
        title="Xác nhận hủy đơn hàng"
        danger
        loading={cancelling}
        confirmLabel="Xác nhận hủy đơn"
        description={
          <div className="space-y-3">
            {cancelPreview ? (
              <div className="rounded-xl bg-[var(--surface-muted)] p-3 text-xs space-y-1.5">
                <div>Phí hủy đơn theo cấu hình: <strong>{formatVnd(cancelPreview.cancellationFeeVnd)}</strong></div>
                <div>Số tiền hoàn dự kiến: <strong>{formatVnd(cancelPreview.refundAmountVnd)}</strong></div>
                <div>{cancelPreview.refundStatusText}</div>
                <div className="pt-1 font-semibold text-[#10083F] dark:text-[#F8C9D0]">
                  Muốn hoàn tiền vui lòng nhắn{" "}
                  <a
                    href="https://zalo.me/0989223122"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-bold"
                  >
                    0989223122 Zalo
                  </a>{" "}
                  và gửi màn hình chụp đến Zalo.
                </div>
              </div>
            ) : null}
            <Textarea
              label="Lý do hủy đơn"
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Nhập lý do hủy đơn..."
            />
          </div>
        }
      />
    </div>
  );
}
