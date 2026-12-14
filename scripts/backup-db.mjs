import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function backup() {
  const outDir = path.join(process.cwd(), "backups");
  fs.mkdirSync(outDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filePath = path.join(outDir, `backup-${stamp}.json`);

  const data = {
    exportedAt: new Date().toISOString(),
    storeSettings: await prisma.storeSettings.findMany(),
    deliveryConfiguration: await prisma.deliveryConfiguration.findMany(),
    staffRoles: await prisma.staffRole.findMany(),
    categories: await prisma.productCategory.findMany(),
    products: await prisma.product.findMany(),
    productImages: await prisma.productImage.findMany(),
    inventories: await prisma.inventory.findMany(),
    users: await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        avatarUrl: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      },
    }),
    customerProfiles: await prisma.customerProfile.findMany(),
    addresses: await prisma.address.findMany(),
    vouchers: await prisma.voucher.findMany(),
    voucherRedemptions: await prisma.voucherRedemption.findMany(),
    orders: await prisma.order.findMany(),
    orderItems: await prisma.orderItem.findMany(),
    payments: await prisma.payment.findMany(),
    paymentTransactions: await prisma.paymentTransaction.findMany(),
    refunds: await prisma.refund.findMany(),
    rewardAccounts: await prisma.rewardAccount.findMany(),
    rewardTransactions: await prisma.rewardTransaction.findMany(),
    feedbacks: await prisma.feedback.findMany(),
    issueReports: await prisma.issueReport.findMany(),
    auditLogs: await prisma.auditLog.findMany(),
  };

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
  console.log(`[backup] Saved snapshot to ${filePath}`);
}

backup()
  .catch((err) => {
    console.error("[backup] Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
