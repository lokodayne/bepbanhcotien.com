import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function restore() {
  const target = process.argv[2];
  if (!target) {
    console.error("Usage: node scripts/restore-db.mjs <path-to-backup.json>");
    process.exit(1);
  }
  const abs = path.resolve(process.cwd(), target);
  const raw = JSON.parse(fs.readFileSync(abs, "utf8"));

  console.log(`[restore] Restoring settings, catalog & vouchers from ${abs} (${raw.exportedAt})...`);
  for (const s of raw.storeSettings || []) {
    await prisma.storeSettings.upsert({ where: { id: s.id }, create: s, update: s });
  }
  for (const d of raw.deliveryConfiguration || []) {
    await prisma.deliveryConfiguration.upsert({ where: { id: d.id }, create: d, update: d });
  }
  for (const c of raw.categories || []) {
    await prisma.productCategory.upsert({ where: { id: c.id }, create: c, update: c });
  }
  for (const p of raw.products || []) {
    await prisma.product.upsert({ where: { id: p.id }, create: p, update: p });
  }
  for (const inv of raw.inventories || []) {
    await prisma.inventory.upsert({ where: { id: inv.id }, create: inv, update: inv });
  }
  console.log("[restore] Completed idempotent configuration & catalog restore.");
}

restore()
  .catch((err) => {
    console.error("[restore] Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
