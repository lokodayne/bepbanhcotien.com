import { formatVnd } from "@/lib/utils";
import type {
  DashboardSummaryData,
  FluentaMode,
  FluentaNavLink,
  FluentaQuickAction,
  FluentaStatCard,
} from "./types";

export function roleLabelVi(role: DashboardSummaryData["user"]["role"]): string {
  if (role === "FOUNDER") return "Chủ bếp";
  if (role === "ADMIN") return "Quản trị viên";
  if (role === "STAFF") return "Nhân viên";
  return "Khách hàng";
}

export function orderStatusVi(status: string): string {
  const map: Record<string, string> = {
    PENDING_CONFIRMATION: "Chờ xác nhận",
    CONFIRMED: "Đã xác nhận",
    PREPARING: "Đang làm bánh",
    READY_FOR_DELIVERY: "Sẵn sàng giao",
    OUT_FOR_DELIVERY: "Đang giao",
    DELIVERED: "Đã giao",
    REJECTED: "Đã từ chối",
    CANCELLED: "Đã hủy",
  };
  return map[status] || status;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function buildFluentaNavLinks(isStaff: boolean): FluentaNavLink[] {
  return [
    { id: "home", label: "Trang chủ", href: "/", icon: "home" },
    { id: "menu", label: "Thực đơn 14 món", href: "/menu", icon: "cake" },
    { id: "overview", label: "Trang tổng quan", href: "/dashboard", icon: "overview", active: true },
    { id: "grid", label: "Danh sách bảng", href: "/dashboards", icon: "grid" },
    { id: "orders", label: "Đơn hàng", href: isStaff ? "/founder/orders" : "/orders", icon: "orders" },
    { id: "vouchers", label: "Mã giảm giá", href: isStaff ? "/founder/vouchers" : "/vouchers", icon: "ticket" },
    { id: "rewards", label: "Điểm thưởng", href: isStaff ? "/founder/rewards" : "/rewards", icon: "award" },
    { id: "settings", label: "Cài đặt", href: "/account/settings", icon: "settings" },
    ...(isStaff
      ? [{ id: "founder", label: "Quản trị cửa hàng", href: "/founder", icon: "shield" as const }]
      : []),
  ];
}

export function buildFluentaStats(
  data: DashboardSummaryData,
  mode: FluentaMode
): FluentaStatCard[] {
  if (mode === "admin" && data.admin) {
    const adm = data.admin;
    return [
      {
        id: "admin-paid-rev",
        label: "Doanh thu đã thanh toán",
        value: formatVnd(adm.paidRevenueVnd),
        sublabel: `Đã giao xong: ${formatVnd(adm.completedRevenueVnd)}`,
        badge: "THỰC THU",
        tone: "pink",
        icon: "wallet",
        href: "/founder/orders",
      },
      {
        id: "admin-pending",
        label: "Đơn chờ xác nhận",
        value: `${adm.pendingOrders} đơn`,
        sublabel: `${adm.awaitingVerifyCount} đơn chờ kiểm tra mã QR`,
        badge: adm.pendingOrders > 0 ? "CẦN DUYỆT" : undefined,
        tone: "peach",
        icon: "clock",
        href: "/founder/orders",
      },
      {
        id: "admin-delivered",
        label: "Đơn đã giao thành công",
        value: `${adm.deliveredOrders} / ${adm.totalOrders}`,
        sublabel: `${adm.outOfStockCount} món đang tạm hết`,
        tone: "sage",
        icon: "check",
        href: "/founder/orders",
      },
      {
        id: "admin-customers",
        label: "Khách hàng mới (30 ngày)",
        value: `${adm.newCustomersCount} khách`,
        sublabel: `${adm.activeVouchersCount} mã giảm giá đang mở`,
        tone: "lavender",
        icon: "users",
        href: "/founder/customers",
      },
    ];
  }

  const cust = data.customer;
  return [
    {
      id: "cust-spent",
      label: "Tổng đã chi tiêu",
      value: formatVnd(cust.totalSpentVnd),
      sublabel:
        cust.paidOrdersCount > 0
          ? `Qua ${cust.paidOrdersCount} đơn đã thanh toán`
          : "Chưa phát sinh chi tiêu",
      badge: cust.pendingPayCount > 0 ? "CHỜ CHUYỂN" : undefined,
      tone: "pink",
      icon: "wallet",
      href: "/orders",
    },
    {
      id: "cust-vouchers",
      label: "Mã giảm giá đang có",
      value: `${cust.usableVouchersCount} mã`,
      sublabel: `Đã dùng ${cust.usedVouchersCount} / tổng ${cust.vouchersTotalCount} mã`,
      badge: cust.usableVouchersCount > 0 ? "CÒN HẠN" : undefined,
      tone: "peach",
      icon: "ticket",
      href: "/vouchers",
    },
    {
      id: "cust-orders",
      label: "Tổng số đơn hàng",
      value: `${cust.totalOrders} đơn`,
      sublabel: `${cust.deliveredOrders} đã giao · ${cust.inProgressOrders} đang xử lý`,
      tone: "sage",
      icon: "package",
      href: "/orders",
    },
    {
      id: "cust-rewards",
      label: "Điểm tích lũy hiện có",
      value: `${cust.rewardPoints} điểm`,
      sublabel: "Tích lũy từ các đơn đặt bánh thực tế",
      tone: "lavender",
      icon: "award",
      href: "/rewards",
    },
  ];
}

export function buildFluentaPromo(data: DashboardSummaryData, mode: FluentaMode) {
  if (mode === "admin" && data.admin) {
    const adm = data.admin;
    const attention = adm.pendingOrders + adm.awaitingVerifyCount + adm.openIssuesCount;
    return {
      title:
        attention > 0
          ? `Có ${attention} việc cần xử lý ngay hôm nay`
          : "Mọi đơn hàng và phản hồi đều đã xử lý gọn gàng",
      subtitle:
        attention > 0
          ? `${adm.pendingOrders} đơn chờ xác nhận, ${adm.awaitingVerifyCount} giao dịch chờ kiểm tra VietQR, ${adm.openIssuesCount} báo cáo sự cố.`
          : "Bạn có thể xem danh sách 14 món bánh, kho mã giảm giá hoặc nhật ký hoạt động.",
      ctaLabel: attention > 0 ? "Mở đơn hàng cần duyệt" : "Xem danh sách đơn hàng",
      ctaHref: "/founder/orders",
    };
  }

  const cust = data.customer;
  if (cust.usableVouchersCount > 0) {
    return {
      title: `Bạn đang có ${cust.usableVouchersCount} mã giảm giá sẵn sàng sử dụng!`,
      subtitle:
        "Chọn món bánh bạn thích rồi dán mã ở bước thanh toán để được giảm trực tiếp.",
      ctaLabel: "Đặt bánh & dùng mã ngay",
      ctaHref: "/menu",
    };
  }

  return {
    title: "Khám phá 14 món bánh tươi mới mỗi ngày",
    subtitle:
      "Bánh nướng, bánh kem và món mát lạnh nhà làm — đặt đơn nhanh và quét mã QR ngân hàng tiện lợi.",
    ctaLabel: "Xem thực đơn 14 món",
    ctaHref: "/menu",
  };
}

export function buildFluentaQuickActions(mode: FluentaMode): FluentaQuickAction[] {
  if (mode === "admin") {
    return [
      { id: "qa-orders", label: "Quản lý đơn & mã QR", href: "/founder/orders", tone: "pink", icon: "orders" },
      { id: "qa-menu", label: "Quản lý 14 món bánh", href: "/founder/products", tone: "peach", icon: "cake" },
      { id: "qa-vouchers", label: "Quản lý mã giảm giá", href: "/founder/vouchers", tone: "sage", icon: "ticket" },
      { id: "qa-grid", label: "Xem dạng bảng lưới", href: "/dashboards", tone: "lavender", icon: "grid" },
    ];
  }

  return [
    { id: "qa-menu", label: "Chọn bánh & đặt mới", href: "/menu", tone: "pink", icon: "cake" },
    { id: "qa-cart", label: "Mở giỏ hàng của tôi", href: "/cart", tone: "peach", icon: "cart" },
    { id: "qa-grid", label: "Xem danh sách bảng", href: "/dashboards", tone: "sage", icon: "grid" },
    { id: "qa-settings", label: "Cài đặt & địa chỉ giao", href: "/account/settings", tone: "lavender", icon: "settings" },
  ];
}
