import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const BRAND_DIR = path.join(ROOT, "public", "brand");
const ICONS_DIR = path.join(ROOT, "public", "icons");

async function main() {
  fs.mkdirSync(BRAND_DIR, { recursive: true });
  fs.mkdirSync(ICONS_DIR, { recursive: true });

  const candidates = ["logo.png", "logo.webp", "logo.jpg", "logo.jpeg", "logo.svg"];
  const found = candidates.map((f) => path.join(BRAND_DIR, f)).find((p) => fs.existsSync(p));

  const sizes = [192, 512];

  if (found) {
    console.log(`[brand:sync-icons] Using official logo: ${found}`);
    for (const size of sizes) {
      await sharp(found)
        .resize(size, size, { fit: "contain", background: { r: 255, g: 249, b: 245, alpha: 1 } })
        .png()
        .toFile(path.join(ICONS_DIR, `icon-${size}.png`));
    }
    await sharp(found)
      .resize(180, 180, { fit: "contain", background: { r: 255, g: 249, b: 245, alpha: 1 } })
      .png()
      .toFile(path.join(ICONS_DIR, "apple-touch-icon.png"));
    console.log("[brand:sync-icons] Generated PWA icons from official logo.");
  } else {
    console.log("[brand:sync-icons] No official logo file found in public/brand/. Generating minimal typographic monogram PWA icons until official logo is uploaded.");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
      <rect width="512" height="512" rx="112" fill="#10083F"/>
      <rect x="28" y="28" width="456" height="456" rx="92" fill="none" stroke="#F6DDE0" stroke-width="6" stroke-opacity="0.45"/>
      <text x="256" y="268" text-anchor="middle" font-family="Georgia, serif" font-size="148" font-weight="700" fill="#FFF9F5">BB</text>
      <text x="256" y="346" text-anchor="middle" font-family="sans-serif" font-size="30" letter-spacing="6" fill="#F8C9D0">CÔ TIÊN</text>
    </svg>`;
    for (const size of sizes) {
      await sharp(Buffer.from(svg)).resize(size, size).png().toFile(path.join(ICONS_DIR, `icon-${size}.png`));
    }
    await sharp(Buffer.from(svg)).resize(180, 180).png().toFile(path.join(ICONS_DIR, "apple-touch-icon.png"));
    console.log("[brand:sync-icons] Generated fallback monogram PWA icons.");
  }
}

main().catch((err) => {
  console.error("[brand:sync-icons] Error:", err);
  process.exit(1);
});
