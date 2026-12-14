import { prisma } from "@/lib/db";
import { CivicHero } from "@/components/home/civic/CivicHero";
import { CivicMenuSection } from "@/components/home/civic/CivicMenuSection";
import { CivicOrderingSteps } from "@/components/home/civic/CivicOrderingSteps";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, allProducts] = await Promise.all([
    prisma.productCategory.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.product.findMany({
      where: { isVisible: true, deletedAt: null },
      orderBy: { sortOrder: "asc" },
      include: {
        category: true,
        inventory: true,
        images: {
          where: { status: "APPROVED" },
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
        },
      },
    }),
  ]);

  const mappedProducts = allProducts.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    priceVnd: p.priceVnd,
    description: p.description,
    imageStatus: p.imageStatus,
    category: { id: p.category.id, slug: p.category.slug, name: p.category.name },
    stock: p.inventory?.stock ?? 0,
    trackInventory: p.inventory?.trackInventory ?? true,
    inStock: !(p.inventory?.trackInventory ?? true) || (p.inventory?.stock ?? 0) > 0,
    primaryImage: p.images[0]
      ? {
          url: p.images[0].url,
          webpUrl: p.images[0].webpUrl,
          avifUrl: p.images[0].avifUrl,
          thumbUrl: p.images[0].thumbUrl,
          altText: p.images[0].altText || p.name,
        }
      : null,
  }));

  const heroShowcase = mappedProducts.filter((p) => p.primaryImage).slice(0, 3);

  return (
    <div className="space-y-14 sm:space-y-16 pb-24">
      <CivicHero showcaseProducts={heroShowcase} />
      <CivicMenuSection categories={categories} products={mappedProducts} />
      <CivicOrderingSteps />
    </div>
  );
}
