import type { DashboardSummaryPayload } from "@/components/dashboard/MapleDashboard";
import { formatDateVi, formatVnd } from "@/lib/utils";
import type { GridListCardItem, GridListWorkspaceData } from "./types";

function formatRelativeOrderMeta(orders: DashboardSummaryPayload["customer"]["recentOrders"]): string {
  if (!orders.length) return "Chưa phát sinh đơn hàng";
  return `Đơn gần nhất ${formatDateVi(orders[0].createdAt)}`;
}

export function buildGridListWorkspaceData(
  summary: DashboardSummaryPayload
): GridListWorkspaceData {
  const isStaff = Boolean(summary.admin);
  const cust = summary.customer;
  const adm = summary.admin;

  const primaryNav: GridListWorkspaceData["primaryNav"] = [
    { id: "home", label: "Trang chủ", href: "/", icon: "home" },
    { id: "maple", label: "Trang tổng quan", href: "/dashboard", icon: "maple" },
    { id: "dashboards", label: "Danh sách bảng", href: "/dashboards", icon: "grid", active: true },
  ];

  const secondaryNav: GridListWorkspaceData["secondaryNav"] = isStaff
    ? [
        { id: "f-orders", label: "Đơn & VietQR", href: "/founder/orders", icon: "orders" },
        { id: "f-products", label: "Thực đơn 14 món", href: "/founder/products", icon: "menu" },
        { id: "f-customers", label: "Khách hàng", href: "/founder/customers", icon: "customers" },
        { id: "f-vouchers", label: "Mã giảm giá", href: "/founder/vouchers", icon: "vouchers" },
      ]
    : [
        { id: "c-orders", label: "Đơn hàng", href: "/orders", icon: "orders" },
        { id: "c-menu", label: "Thực đơn 14 món", href: "/menu", icon: "menu" },
        { id: "c-vouchers", label: "Mã giảm giá", href: "/vouchers", icon: "vouchers" },
        { id: "c-rewards", label: "Điểm thưởng", href: "/rewards", icon: "rewards" },
      ];

  const customerCards: GridListCardItem[] = [
    {
      id: "customer-spending",
      title: "Chi tiêu cá nhân",
      description: `Đã thanh toán ${formatVnd(cust.totalSpentVnd)} qua ${cust.paidOrdersCount} đơn VietQR`,
      updatedLabel:
        cust.pendingPayCount > 0
          ? `${cust.pendingPayCount} đơn đang chờ chuyển khoản`
          : formatRelativeOrderMeta(cust.recentOrders),
      updatedRank: 1,
      href: "/dashboard",
      tone: "navy",
      icon: "grid",
    },
    {
      id: "customer-vouchers",
      title: "Mã giảm giá của tôi",
      description: `${cust.usableVouchersCount} mã khả dụng, ${cust.usedVouchersCount} mã đã sử dụng`,
      updatedLabel: `Tổng ${cust.vouchersTotalCount} mã gắn với tài khoản`,
      updatedRank: 2,
      href: "/vouchers",
      tone: "navy",
      icon: "grid",
    },
    {
      id: "customer-orders",
      title: "Đơn hàng & Giao bánh",
      description:
        cust.totalOrders > 0
          ? `${cust.deliveredOrders} đơn đã giao, ${cust.inProgressOrders} đơn đang xử lý`
          : undefined,
      updatedLabel: `Tổng ${cust.totalOrders} đơn đã đặt`,
      updatedRank: 3,
      href: "/orders",
      tone: "navy",
      icon: "grid",
    },
    {
      id: "customer-rewards",
      title: "Điểm thưởng của tôi",
      description: `${cust.rewardPoints} điểm tích lũy từ các đơn hàng thực tế`,
      updatedLabel: `Hỗ trợ trực tiếp 0989 223122`,
      updatedRank: 4,
      href: "/rewards",
      tone: "rose",
      icon: "flag",
    },
  ];

  const adminCards: GridListCardItem[] = adm
    ? [
        {
          id: "admin-revenue",
          title: "Doanh thu VietQR",
          description: `Thực thu ${formatVnd(adm.paidRevenueVnd)} từ ${adm.paidOrdersCount} đơn đã đối soát`,
          updatedLabel: `Hoàn tất giao: ${formatVnd(adm.completedRevenueVnd)}`,
          updatedRank: 1,
          href: "/founder",
          tone: "navy",
          icon: "grid",
        },
        {
          id: "admin-orders",
          title: "Đơn chờ xác nhận",
          description: `${adm.pendingOrders} đơn cần duyệt, ${adm.awaitingVerifyCount} đơn chờ kiểm tra VietQR`,
          updatedLabel: `${adm.deliveredOrders}/${adm.totalOrders} đơn đã giao`,
          updatedRank: 2,
          href: "/founder/orders",
          tone: "navy",
          icon: "grid",
        },
        {
          id: "admin-catalog",
          title: "Thực đơn 14 sản phẩm",
          description: `${adm.outOfStockCount} món tạm hết, ${adm.pendingImageReviewCount} món chờ duyệt ảnh`,
          updatedLabel: `${adm.totalProductsCount} sản phẩm trong cơ sở dữ liệu`,
          updatedRank: 3,
          href: "/founder/products",
          tone: "navy",
          icon: "grid",
        },
        {
          id: "admin-issues",
          title: "Sự cố & Hỗ trợ khách",
          description:
            adm.openIssuesCount === 0
              ? "Không có báo cáo sự cố tồn đọng"
              : `${adm.openIssuesCount} báo cáo sự cố đang mở cần phản hồi`,
          updatedLabel: `Hoàn tiền chờ xử lý: ${formatVnd(adm.refundingAmountVnd)}`,
          updatedRank: 4,
          href: "/founder/issues",
          tone: "rose",
          icon: "flag",
        },
        {
          id: "admin-vouchers",
          title: "Mã giảm giá cửa hàng",
          description: `${adm.activeVouchersCount} mã đang hiệu lực, ${adm.voucherRedemptionsCount} lượt đã quy đổi`,
          updatedLabel: "Quà chào mừng và chương trình ưu đãi",
          updatedRank: 5,
          href: "/founder/vouchers",
          tone: "navy",
          icon: "grid",
        },
        {
          id: "admin-customers",
          title: "Khách hàng & Nhật ký",
          description: `${adm.newCustomersCount} tài khoản khách mới trong 30 ngày gần nhất`,
          updatedLabel: "Quản lý trạng thái tài khoản & Nhật ký hệ thống",
          updatedRank: 6,
          href: "/founder/customers",
          tone: "rose",
          icon: "flag",
        },
      ]
    : [];

  return {
    primaryNav,
    secondaryNav,
    promo: isStaff
      ? {
          title: "Mở trang quản trị cửa hàng",
          body: "Xem doanh thu, đối soát chuyển khoản VietQR và duyệt ảnh thực đơn.",
          href: "/founder",
        }
      : {
          title: "Cài ứng dụng Bếp Bánh Cô Tiên",
          body: "Mở nhanh thực đơn 14 món và theo dõi giao bánh ngay từ màn hình chính.",
          href: "/install",
        },
    primaryCta: isStaff
      ? { label: "Tạo mã giảm", href: "/founder/vouchers" }
      : { label: "Đặt bánh mới", href: "/menu" },
    footerHighlight: isStaff
      ? {
          label: "Đối soát",
          pill: `${adm?.awaitingVerifyCount ?? 0} chờ`,
          href: "/founder/orders",
        }
      : {
          label: "Mã giảm giá",
          pill: `${cust.usableVouchersCount} mã`,
          href: "/vouchers",
        },
    banner: {
      title: isStaff
        ? "Làm quen với danh sách bảng quản lý cửa hàng"
        : "Làm quen với danh sách bảng theo dõi của bạn",
      bullets: isStaff
        ? [
            "Mỗi thẻ hiển thị số liệu thật của cửa hàng (đơn hàng, chuyển khoản VietQR, 14 món bánh, mã giảm giá)",
            "Các bảng được gắn sao sẽ tự động đưa lên đầu danh sách để bạn mở nhanh hơn",
            "Bấm nút Tạo bảng mới để ghim thêm mục quản lý bạn mở hằng ngày",
          ]
        : [
            "Mỗi thẻ hiển thị số liệu thật về số tiền đã chi, mã giảm giá đang có, đơn hàng và điểm thưởng",
            "Bấm biểu tượng ngôi sao để ghim bảng bạn xem thường xuyên lên đầu danh sách",
            "Bấm nút Tạo bảng mới để ghim nhanh danh mục bánh hoặc đơn hàng vào đây",
          ],
    },
    cards: isStaff ? adminCards : customerCards,
  };
}
