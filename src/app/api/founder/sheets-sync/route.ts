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
      }),
    ]);

    return jsonOk({
      syncedAt: new Date().toISOString(),
      users: users.map((u) => ({
        id: u.id,
        name: u.name,
        phone: u.phone || "",
        email: u.email,
        role: u.role,
        status: u.status,
        totalOrders: (u as unknown as { profile?: { totalOrders?: number } }).profile?.totalOrders ?? 0,
        totalSpentVnd: (u as unknown as { profile?: { totalSpentVnd?: number } }).profile?.totalSpentVnd ?? 0,
        rewardPoints: (u as unknown as { rewardAccount?: { balance?: number } }).rewardAccount?.balance ?? 0,
        createdAt: u.createdAt,
      })),
      orders: orders.map((o) => ({
        orderCode: o.orderCode,
        status: o.status,
        paymentStatus: o.paymentStatus,
        recipientName: o.recipientName,
        recipientPhone: o.recipientPhone,
        address: `${(o as unknown as { streetDetail?: string; shippingDetail?: string }).streetDetail || (o as unknown as { shippingDetail?: string }).shippingDetail || ""}, ${(o as unknown as { ward?: string; shippingWard?: string }).ward || (o as unknown as { shippingWard?: string }).shippingWard || ""}, ${(o as unknown as { province?: string; shippingProvince?: string }).province || (o as unknown as { shippingProvince?: string }).shippingProvince || ""}`,
        totalVnd: o.totalVnd,
        voucherCode: (o as unknown as { voucherCode?: string; voucherId?: string }).voucherCode || "",
        itemsSummary: ((o as unknown as { items?: Array<{ productName: string; quantity: number }> }).items || [])
          .map((i) => `${i.productName} x${i.quantity}`)
          .join("; "),
        createdAt: o.createdAt,
      })),
      products: products.map((p) => ({
        slug: p.slug,
        name: p.name,
        category: (p as unknown as { category?: { name?: string } }).category?.name || "",
        priceVnd: p.priceVnd,
        stock: (p as unknown as { inventory?: { stock?: number } }).inventory?.stock ?? 0,
        isVisible: p.isVisible,
      })),
      vouchers: vouchers.map((v) => ({
        code: v.code,
        title: v.title,
        discountType: v.discountType,
        discountValue: v.discountValue,
        usedCount: (v as unknown as { usedCount?: number }).usedCount ?? 0,
        isActive: v.isActive,
        expiresAt: v.expiresAt,
      })),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
