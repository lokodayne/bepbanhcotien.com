import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const product = await prisma.product.findFirst({
      where: { slug, isVisible: true, deletedAt: null },
      include: {
        category: true,
        inventory: true,
        images: {
          where: { status: "APPROVED" },
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        },
      },
    });

    if (!product) {
      return jsonError("Không tìm thấy sản phẩm.", 404, "NOT_FOUND");
    }

    return jsonOk({
      product: {
        id: product.id,
        slug: product.slug,
        name: product.name,
        priceVnd: product.priceVnd,
        description: product.description,
        imageStatus: product.imageStatus,
        category: { id: product.category.id, slug: product.category.slug, name: product.category.name },
        stock: product.inventory?.stock ?? 0,
        trackInventory: product.inventory?.trackInventory ?? true,
        inStock: !(product.inventory?.trackInventory ?? true) || (product.inventory?.stock ?? 0) > 0,
        images: product.images.map((i) => ({
          id: i.id,
          url: i.url,
          webpUrl: i.webpUrl,
          avifUrl: i.avifUrl,
          thumbUrl: i.thumbUrl,
          altText: i.altText || product.name,
        })),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
