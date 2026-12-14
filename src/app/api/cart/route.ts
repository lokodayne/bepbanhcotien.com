import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { resolveOrCreateCart } from "@/lib/cart-server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const cart = await resolveOrCreateCart(false);
    if (!cart) {
      return jsonOk({ items: [], subtotalVnd: 0, itemCount: 0 });
    }

    const items = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: {
        product: {
          include: {
            inventory: true,
            images: {
              where: { status: "APPROVED" },
              orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const mapped = items
      .filter((i) => i.product.isVisible && !i.product.deletedAt)
      .map((i) => ({
        id: i.id,
        productId: i.productId,
        slug: i.product.slug,
        name: i.product.name,
        unitPriceVnd: i.product.priceVnd,
        quantity: i.quantity,
        lineTotalVnd: i.product.priceVnd * i.quantity,
        stock: i.product.inventory?.stock ?? 0,
        trackInventory: i.product.inventory?.trackInventory ?? true,
        thumbUrl: i.product.images[0]?.thumbUrl || i.product.images[0]?.url || null,
      }));

    const subtotalVnd = mapped.reduce((s, i) => s + i.lineTotalVnd, 0);
    const itemCount = mapped.reduce((s, i) => s + i.quantity, 0);

    return jsonOk({ items: mapped, subtotalVnd, itemCount });
  } catch (err) {
    return handleApiError(err);
  }
}
