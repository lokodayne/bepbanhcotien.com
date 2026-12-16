import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { resolveOrCreateCart } from "@/lib/cart-server";

export const runtime = "nodejs";

const AddItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(50).default(1),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const { productId, quantity } = AddItemSchema.parse(await req.json());

    const [product, cart] = await Promise.all([
      prisma.product.findFirst({
        where: { id: productId, isVisible: true, deletedAt: null },
        include: { inventory: true },
      }),
      resolveOrCreateCart(true),
    ]);
    if (!product) {
      return jsonError("Sản phẩm không tồn tại hoặc tạm ngừng bán.", 404, "PRODUCT_NOT_FOUND");
    }
    if (!cart) {
      return jsonError("Không thể khởi tạo giỏ hàng.", 500, "CART_ERROR");
    }

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });

    const nextQty = (existing?.quantity || 0) + quantity;
    if (product.inventory?.trackInventory && nextQty > product.inventory.stock) {
      return jsonError(
        `Sản phẩm "${product.name}" chỉ còn ${product.inventory.stock} phần trong kho.`,
        409,
        "INSUFFICIENT_STOCK"
      );
    }

    const item = await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity: nextQty },
    });

    const agg = await prisma.cartItem.aggregate({
      where: { cartId: cart.id },
      _sum: { quantity: true },
    });

    return jsonOk({ item, itemCount: agg._sum.quantity || 0 }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
