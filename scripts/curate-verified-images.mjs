import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const KEEP_VERIFIED = new Set([
  "castella-phomai",
  "banh-mi-hoa-cuc",
  "flan-gato",
  "tiramisu",
  "matchamisu",
]);

const REFINE_TARGETS = [
  {
    slug: "cake-chuoi-healthy",
    query: "banana bread slice",
    mustAll: ["banana"],
    mustNot: ["rack", "oven", "smoothie", "muffin"],
  },
  {
    slug: "cake-tao-hanh-nhan",
    query: "apple cake slice",
    mustAll: ["apple", "cake"],
    mustNot: ["pumpkin", "pie", "cider", "laptop"],
  },
  {
    slug: "sua-chua",
    query: "plain yogurt glass",
    mustAll: ["yogurt"],
    mustNot: ["pretzel", "nutella", "chicken", "curry", "soup"],
  },
];

const REVERT_TO_PENDING_REVIEW = [
  "banh-bo-thot-not-nuong",
  "bong-lan-trung-muoi",
  "olong-nhan-lai",
  "tau-hu-singapore",
  "sua-chua-pho-mai",
  "sua-chua-to-yen",
];

async function fetchRefined(target) {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
    target.query
  )}&license_type=commercial&page_size=15&extension=jpg`;
  const res = await fetch(url, {
    headers: { "User-Agent": "BepBanhCoTienBakery/1.0" },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const list = Array.isArray(data?.results) ? data.results : [];
  for (const item of list) {
    const lic = String(item.license || "").toLowerCase();
    if (lic.includes("nd") || lic.includes("nc")) continue;
    if ((item.width || 0) < 700 || (item.height || 0) < 500) continue;
    const title = String(item.title || "").toLowerCase();
    if (!target.mustAll.every((k) => title.includes(k))) continue;
    if (target.mustNot.some((k) => title.includes(k))) continue;
    try {
      const imgRes = await fetch(item.url, {
        headers: { "User-Agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(10000),
      });
      if (!imgRes.ok) continue;
      const buf = Buffer.from(await imgRes.arrayBuffer());
      if (buf.length < 15000) continue;

      const outDir = path.join(process.cwd(), "public", "media", "products", target.slug);
      fs.mkdirSync(outDir, { recursive: true });
      await sharp(buf).rotate().resize(1000, 1000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toFile(path.join(outDir, "main.webp"));
      await sharp(buf).rotate().resize(1000, 1000, { fit: "inside", withoutEnlargement: true }).avif({ quality: 72 }).toFile(path.join(outDir, "main.avif"));
      await sharp(buf).rotate().resize(520, 520, { fit: "cover" }).webp({ quality: 84 }).toFile(path.join(outDir, "thumb.webp"));

      return {
        url: `/media/products/${target.slug}/main.webp`,
        webpUrl: `/media/products/${target.slug}/main.webp`,
        avifUrl: `/media/products/${target.slug}/main.avif`,
        thumbUrl: `/media/products/${target.slug}/thumb.webp`,
        sourceUrl: item.foreign_landing_url || item.url,
        title: item.title,
        licenseInfo: `${lic.toUpperCase()} ${item.license_version || ""} — ${item.creator || "Creator"} (Openverse)`,
      };
    } catch {
      continue;
    }
  }
  return null;
}

async function main() {
  for (const slug of REVERT_TO_PENDING_REVIEW) {
    if (KEEP_VERIFIED.has(slug)) continue;
    const product = await prisma.product.findUnique({ where: { slug } });
    if (!product) continue;
    await prisma.productImage.deleteMany({
      where: { productId: product.id, NOT: { licenseInfo: { contains: "Founder uploaded" } } },
    });
    await prisma.product.update({
      where: { id: product.id },
      data: { imageStatus: "PENDING_REVIEW" },
    });
    console.log(`[curate] ${slug} -> image_pending_review (no mismatched dish kept)`);
  }

  for (const target of REFINE_TARGETS) {
    const product = await prisma.product.findUnique({ where: { slug: target.slug } });
    if (!product) continue;
    const picked = await fetchRefined(target);
    await prisma.productImage.deleteMany({
      where: { productId: product.id, NOT: { licenseInfo: { contains: "Founder uploaded" } } },
    });
    if (!picked) {
      await prisma.product.update({ where: { id: product.id }, data: { imageStatus: "PENDING_REVIEW" } });
      console.log(`[curate] ${target.slug} -> image_pending_review`);
    } else {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: picked.url,
          webpUrl: picked.webpUrl,
          avifUrl: picked.avifUrl,
          thumbUrl: picked.thumbUrl,
          sourceUrl: picked.sourceUrl,
          licenseInfo: picked.licenseInfo,
          altText: product.name,
          status: "APPROVED",
          isPrimary: true,
          sortOrder: 0,
        },
      });
      await prisma.product.update({ where: { id: product.id }, data: { imageStatus: "APPROVED" } });
      console.log(`[curate] OK ${target.slug} -> "${picked.title}" (${picked.licenseInfo})`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
