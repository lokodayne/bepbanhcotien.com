import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const expected = (process.env.SHEETS_SYNC_SECRET || process.env.AUTH_SECRET || "").trim();
    const provided = req.headers.get("x-sync-secret")?.trim() || "";
    if (!expected || provided !== expected) {
      return jsonError("Unauthorized", 401, "UNAUTHORIZED");
    }

    const [users, orders, products, vouchers] = await Promise.all([
      prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        include: { customerProfile: true, rewardAccount: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        include: { items: true, payment: true },
      }),
      prisma.product.findMany({
        where: { deletedAt: null },
        orderBy: { sortOrder: "asc" },
        include: { category: true, inventory: true },
      }),
      prisma.voucher.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { redemptions: true } } },
      }),
    ]);

    // Aggregate real order count & paid spending per user directly from Orders
    const statsByUser = new Map<string, { orders: number; spentVnd: number }>();
    for (const o of orders) {
      const st = statsByUser.get(o.userId) || { orders: 0, spentVnd: 0 };
      st.orders += 1;
      if (o.paymentStatus === "PAID") st.spentVnd += o.totalVnd;
      statsByUser.set(o.userId, st);
    }

    return jsonOk({
      syncedAt: new Date().toISOString(),
      users: users.map((u) => {
        const st = statsByUser.get(u.id) || { orders: 0, spentVnd: 0 };
        return {
          id: u.id,
          name: u.name,
          phone: u.phone || "",
          email: u.email,
          role: u.role,
          status: u.status,
          totalOrders: st.orders,
          totalSpentVnd: st.spentVnd,
          rewardPoints: u.rewardAccount?.balancePoints ?? 0,
          createdAt: u.createdAt,
        };
      }),
      orders: orders.map((o) => ({
        orderCode: o.orderCode,
        status: o.status,
        paymentStatus: o.paymentStatus,
        recipientName: o.recipientName,
        recipientPhone: o.recipientPhone,
        address: [o.streetAddress, o.ward, o.province].filter(Boolean).join(", "),
        totalVnd: o.totalVnd,
        voucherCode: o.voucherCodeSnapshot || "",
        itemsSummary: o.items
          .map((i) => `${i.productNameSnapshot} x${i.quantity}`)
          .join("; "),
        createdAt: o.createdAt,
      })),
      products: products.map((p) => ({
        slug: p.slug,
        name: p.name,
        category: p.category?.name || "",
        priceVnd: p.priceVnd,
        stock: p.inventory?.stock ?? 0,
        isVisible: p.isVisible,
      })),
      vouchers: vouchers.map((v) => ({
        code: v.code,
        title: v.title,
        discountType: v.discountType,
        discountValue: v.discountValue,
        usedCount: v._count?.redemptions ?? 0,
        isActive: v.isActive,
        expiresAt: v.expiresAt,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
