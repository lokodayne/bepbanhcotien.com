export interface DashboardSummaryData {
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
    role: "FOUNDER" | "ADMIN" | "STAFF" | "CUSTOMER";
    emailVerified: boolean;
    totpEnabled: boolean;
    createdAt?: string;
  };
  customer: {
    totalSpentVnd: number;
    paidOrdersCount: number;
    pendingPayVnd: number;
    pendingPayCount: number;
    totalOrders: number;
    deliveredOrders: number;
    inProgressOrders: number;
    rewardPoints: number;
    refundPendingCount: number;
    vouchersTotalCount: number;
    usableVouchersCount: number;
    usedVouchersCount: number;
    vouchers: Array<{
      id: string;
      code: string;
      title: string;
      discountType: string;
      discountValue: number;
      maxDiscountVnd: number | null;
      minOrderVnd: number;
      expiresAt: string;
      isUsable: boolean;
      isUsed: boolean;
      isExpired: boolean;
      isWelcomeGift: boolean;
    }>;
    recentOrders: Array<{
      id: string;
      orderCode: string;
      status: string;
      paymentStatus: string;
      totalVnd: number;
      createdAt: string;
    }>;
  };
  admin: null | {
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    paidOrdersCount: number;
    paidRevenueVnd: number;
    completedRevenueVnd: number;
    refundingAmountVnd: number;
    awaitingVerifyCount: number;
    totalProductsCount: number;
    outOfStockCount: number;
    pendingImageReviewCount: number;
    activeVouchersCount: number;
    voucherRedemptionsCount: number;
    newCustomersCount: number;
    openIssuesCount: number;
    topProducts: Array<{
      productId: string;
      name: string;
      quantitySold: number;
      revenueVnd: number;
    }>;
    timeSeries: Array<{
      date: string;
      orders: number;
      paidRevenueVnd: number;
    }>;
  };
}

export type FluentaMode = "customer" | "admin";

export interface FluentaStatCard {
  id: string;
  label: string;
  value: string;
  sublabel: string;
  badge?: string;
  tone: "pink" | "peach" | "sage" | "lavender";
  icon: "wallet" | "ticket" | "package" | "award" | "clock" | "check" | "users";
  href: string;
}

export interface FluentaQuickAction {
  id: string;
  label: string;
  href: string;
  tone: "pink" | "peach" | "sage" | "lavender";
  icon: "cake" | "cart" | "grid" | "settings" | "orders" | "ticket" | "shield";
}

export interface FluentaNavLink {
  id: string;
  label: string;
  href: string;
  icon: "home" | "cake" | "overview" | "grid" | "orders" | "ticket" | "award" | "settings" | "shield";
  active?: boolean;
}
