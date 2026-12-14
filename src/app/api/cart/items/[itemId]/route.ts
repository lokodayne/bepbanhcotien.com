import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { resolveOrCreateCart } from "@/lib/cart-server";

export const runtime = "nodejs";

const UpdateQtySchema = z.object({
  quantity: z.number().int().min(0).max(50),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ itemId: string }> }) {
  try {
    assertCsrf(req);
    const { itemId } = await context.params;
    const { quantity } = UpdateQtySchema.parse(await req.json());

    const cart = await resolveOrCreateCart(false);
    if (!cart) return jsonError("Giỏ hàng trống.", 404, "CART_NOT_FOUND");

    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
      include: { product: { include: { inventory: true } } },
    });
    if (!item) return jsonError("Không tìm thấy sản phẩm trong giỏ.", 404, "ITEM_NOT_FOUND");

    if (quantity === 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
      return jsonOk({ deleted: true });
    }

    if (item.product.inventory?.trackInventory && quantity > item.product.inventory.stock) {
      return jsonError(
        `Sản phẩm "${item.product.name}" chỉ còn ${item.product.inventory.stock} phần.`,
        409,
        "INSUFFICIENT_STOCK"
      );
    }

    const updated = await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });

    return jsonOk({ item: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ itemId: string }> }) {
  try {
    assertCsrf(req);
    const { itemId } = await context.params;
    const cart = await resolveOrCreateCart(false);
    if (!cart) return jsonError("Giỏ hàng trống.", 404, "CART_NOT_FOUND");

    await prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
    return jsonOk({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}
