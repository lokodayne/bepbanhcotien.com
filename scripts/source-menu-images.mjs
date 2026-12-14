import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const MENU_SOURCING = [
  {
    slug: "banh-bo-thot-not-nuong",
    pinterestQuery: "Thai palm sugar honeycomb cake",
    openverseQueries: ["honeycomb cake", "pandan cake", "palm sugar cake"],
    mustMatch: ["cake", "banh", "pandan", "honeycomb"],
  },
  {
    slug: "castella-phomai",
    pinterestQuery: "Japanese cheese castella cake",
    openverseQueries: ["japanese cheesecake", "castella cake", "sponge cheesecake"],
    mustMatch: ["castella", "cheesecake", "cake"],
  },
  {
    slug: "bong-lan-trung-muoi",
    pinterestQuery: "Vietnamese salted egg sponge cake",
    openverseQueries: ["salted egg sponge cake", "vietnamese sponge cake", "floss sponge cake"],
    mustMatch: ["cake", "sponge", "egg", "bong lan"],
  },
  {
    slug: "banh-mi-hoa-cuc",
    pinterestQuery: "Vietnamese brioche flower bread",
    openverseQueries: ["brioche bread loaf", "braided brioche", "french brioche"],
    mustMatch: ["brioche", "bread"],
  },
  {
    slug: "flan-gato",
    pinterestQuery: "caramel flan cake",
    openverseQueries: ["caramel flan cake", "creme caramel flan", "flan dessert"],
    mustMatch: ["flan", "caramel", "pudding", "cake"],
  },
  {
    slug: "cake-chuoi-healthy",
    pinterestQuery: "healthy banana cake",
    openverseQueries: ["banana bread cake", "banana loaf slice", "banana cake"],
    mustMatch: ["banana"],
  },
  {
    slug: "cake-tao-hanh-nhan",
    pinterestQuery: "apple almond cake",
    openverseQueries: ["apple almond cake", "apple cake slice", "baked apple cake"],
    mustMatch: ["apple", "cake", "tart"],
  },
  {
    slug: "tiramisu",
    pinterestQuery: "classic tiramisu cake",
    openverseQueries: ["tiramisu cake", "tiramisu dessert"],
    mustMatch: ["tiramisu"],
  },
  {
    slug: "matchamisu",
    pinterestQuery: "matcha tiramisu",
    openverseQueries: ["matcha tiramisu", "green tea tiramisu", "matcha cake cream"],
    mustMatch: ["matcha", "green tea", "tiramisu"],
  },
  {
    slug: "olong-nhan-lai",
    pinterestQuery: "oolong longan jasmine cake",
    openverseQueries: ["oolong cake", "jasmine tea cake", "white cream sponge cake"],
    mustMatch: ["cake", "cream", "mousse", "tea"],
  },
  {
    slug: "tau-hu-singapore",
    pinterestQuery: "Singapore soybean pudding",
    openverseQueries: ["soybean pudding", "tofu pudding dessert", "panna cotta dessert"],
    mustMatch: ["pudding", "tofu", "douhua", "panna cotta", "soy"],
  },
  {
    slug: "sua-chua",
    pinterestQuery: "Vietnamese yogurt dessert",
    openverseQueries: ["yogurt dessert jar", "plain yogurt cup", "homemade yogurt"],
    mustMatch: ["yogurt", "yoghurt"],
  },
  {
    slug: "sua-chua-pho-mai",
    pinterestQuery: "cheese yogurt dessert",
    openverseQueries: ["yogurt cheesecake cup", "cream cheese yogurt dessert", "yogurt parfait"],
    mustMatch: ["yogurt", "yoghurt", "cheese", "parfait"],
  },
  {
    slug: "sua-chua-to-yen",
    pinterestQuery: "bird nest yogurt dessert",
    openverseQueries: ["bird nest dessert", "honey yogurt glass", "asian milk pudding jar"],
    mustMatch: ["yogurt", "yoghurt", "bird", "pudding", "dessert"],
  },
];

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function searchOpenverse(query, mustMatch) {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(
    query
  )}&license_type=commercial&page_size=12&extension=jpg`;
  const res = await fetch(url, {
    headers: { "User-Agent": "BepBanhCoTienBakery/1.0 (https://bepbanhcotien.com)" },
  });
  if (!res.ok) return [];
  const data = await res.json();
  const list = Array.isArray(data?.results) ? data.results : [];
  return list
    .filter((item) => {
      if (!item.url) return false;
      if ((item.width || 0) < 600 || (item.height || 0) < 400) return false;
      const title = (item.title || "").toLowerCase();
      if (title.includes("sign") || title.includes("menu") || title.includes("logo") || title.includes("fossil")) {
        return false;
      }
      return mustMatch.some((kw) => title.includes(kw));
    })
    .map((item) => ({
      imageUrl: item.url,
      sourceUrl: item.foreign_landing_url || item.url,
      title: item.title || query,
      licenseInfo: `${String(item.license || "cc").toUpperCase()} ${item.license_version || ""} — ${item.creator || "Creator"} (Openverse)`,
    }));
}

async function downloadAndOptimize(slug, imageUrl) {
  const outDir = path.join(process.cwd(), "public", "media", "products", slug);
  fs.mkdirSync(outDir, { recursive: true });
  const res = await fetch(imageUrl, {
    headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 8000) throw new Error("Image too small");

  await sharp(buf)
    .rotate()
    .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toFile(path.join(outDir, "main.webp"));

  await sharp(buf)
    .rotate()
    .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
    .avif({ quality: 72 })
    .toFile(path.join(outDir, "main.avif"));

  await sharp(buf)
    .rotate()
    .resize(520, 520, { fit: "cover" })
    .webp({ quality: 84 })
    .toFile(path.join(outDir, "thumb.webp"));

  return {
    url: `/media/products/${slug}/main.webp`,
    webpUrl: `/media/products/${slug}/main.webp`,
    avifUrl: `/media/products/${slug}/main.avif`,
    thumbUrl: `/media/products/${slug}/thumb.webp`,
  };
}

async function main() {
  for (const item of MENU_SOURCING) {
    const product = await prisma.product.findUnique({
      where: { slug: item.slug },
      include: { images: true },
    });
    if (!product) continue;

    if (product.images.some((i) => i.status === "APPROVED" && i.licenseInfo?.includes("Founder uploaded"))) {
      console.log(`[media:source] Skip ${item.slug} (Founder uploaded)`);
      continue;
    }

    const pinterestUrl = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(item.pinterestQuery)}`;
    let savedResult = null;

    for (const q of item.openverseQueries) {
      try {
        const candidates = await searchOpenverse(q, item.mustMatch);
        for (const cand of candidates.slice(0, 3)) {
          try {
            const files = await downloadAndOptimize(item.slug, cand.imageUrl);
            savedResult = { files, cand };
            break;
          } catch {
            // try next candidate
          }
        }
        if (savedResult) break;
      } catch (e) {
        console.warn(`[media:source] Openverse query error "${q}":`, e.message);
      }
      await sleep(350);
    }

    if (!savedResult) {
      await prisma.product.update({
        where: { id: product.id },
        data: { imageStatus: "PENDING_REVIEW", pinterestSearchUrl: pinterestUrl },
      });
      console.log(`[media:source] ${item.slug} -> image_pending_review`);
      continue;
    }

    await prisma.$transaction(async (tx) => {
      await tx.productImage.deleteMany({
        where: { productId: product.id, NOT: { licenseInfo: { contains: "Founder uploaded" } } },
      });
      const img = await tx.productImage.create({
        data: {
          productId: product.id,
          url: savedResult.files.url,
          webpUrl: savedResult.files.webpUrl,
          avifUrl: savedResult.files.avifUrl,
          thumbUrl: savedResult.files.thumbUrl,
          sourceUrl: savedResult.cand.sourceUrl,
          licenseInfo: savedResult.cand.licenseInfo,
          altText: product.name,
          status: "APPROVED",
          isPrimary: true,
          sortOrder: 0,
        },
      });
      await tx.productImageVersion.create({
        data: {
          productId: product.id,
          imageId: img.id,
          url: savedResult.files.url,
          webpUrl: savedResult.files.webpUrl,
          avifUrl: savedResult.files.avifUrl,
          thumbUrl: savedResult.files.thumbUrl,
          note: `Commercial-safe Openverse photo (${savedResult.cand.title})`,
          changedByEmail: "system@bepbanhcotien.com",
        },
      });
      await tx.product.update({
        where: { id: product.id },
        data: { imageStatus: "APPROVED", pinterestSearchUrl: pinterestUrl },
      });
    });

    console.log(`[media:source] OK ${item.slug} -> "${savedResult.cand.title}" (${savedResult.cand.licenseInfo})`);
    await sleep(300);
  }
}

main()
  .catch((err) => {
    console.error("[media:source] Error:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
