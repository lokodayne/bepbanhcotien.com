import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const category = sp.get("category");
    const q = sp.get("q")?.trim();
    const sort = sp.get("sort") || "default";
    const featured = sp.get("featured") === "true";

    const products = await prisma.product.findMany({
      where: {
        isVisible: true,
        deletedAt: null,
        ...(featured ? { isFeatured: true } : {}),
        ...(category && category !== "all" ? { category: { slug: category } } : {}),
        ...(q ? { name: { contains: q, mode: "insensitive" } } : {}),
      },
      include: {
        category: true,
        inventory: true,
        images: {
          where: { status: { in: ["APPROVED", "PENDING_REVIEW"] } },
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        },
      },
      orderBy:
        sort === "price_asc"
          ? { priceVnd: "asc" }
          : sort === "price_desc"
          ? { priceVnd: "desc" }
          : { sortOrder: "asc" },
    });

    const mapped = products.map((p) => {
      const approvedImg = p.images.find((i) => i.status === "APPROVED");
      const previewImg = approvedImg || null;
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        priceVnd: p.priceVnd,
        description: p.description,
        isFeatured: p.isFeatured,
        imageStatus: p.imageStatus,
        category: { id: p.category.id, slug: p.category.slug, name: p.category.name },
        stock: p.inventory?.stock ?? 0,
        trackInventory: p.inventory?.trackInventory ?? true,
        inStock: !(p.inventory?.trackInventory ?? true) || (p.inventory?.stock ?? 0) > 0,
        primaryImage: previewImg
          ? {
              url: previewImg.url,
              webpUrl: previewImg.webpUrl,
              avifUrl: previewImg.avifUrl,
              thumbUrl: previewImg.thumbUrl,
              altText: previewImg.altText || p.name,
            }
          : null,
      };
    });

    return jsonOk({ products: mapped });
  } catch (err) {
    return handleApiError(err);
  }
}
