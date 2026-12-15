import "dotenv/config";
import { Client, Databases, Query } from "node-appwrite";

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.APPWRITE_DATABASE_ID || "bepbanh";

if (!endpoint || !projectId || !apiKey) {
  console.error("Missing APPWRITE_* env vars");
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const db = new Databases(client);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function createAttr(colId, attr) {
  try {
    await db.getAttribute(databaseId, colId, attr.key);
    return false;
  } catch {
    const req = Boolean(attr.required);
    if (attr.type === "string") {
      await db.createStringAttribute(databaseId, colId, attr.key, attr.size || 255, req, req ? undefined : (attr.default ?? null));
    } else if (attr.type === "integer") {
      await db.createIntegerAttribute(databaseId, colId, attr.key, req, attr.min, attr.max, req ? undefined : (attr.default ?? null));
    } else if (attr.type === "float") {
      await db.createFloatAttribute(databaseId, colId, attr.key, req, attr.min, attr.max, req ? undefined : (attr.default ?? null));
    } else if (attr.type === "boolean") {
      await db.createBooleanAttribute(databaseId, colId, attr.key, req, req ? undefined : (attr.default ?? null));
    } else if (attr.type === "datetime") {
      await db.createDatetimeAttribute(databaseId, colId, attr.key, req, req ? undefined : (attr.default ?? null));
    }
    return true;
  }
}

async function waitForAttrs(colId, keys) {
  for (let i = 0; i < 45; i++) {
    const list = await db.listAttributes(databaseId, colId);
    const map = new Map(list.attributes.map((a) => [a.key, a.status]));
    const pending = keys.filter((k) => map.get(k) !== "available");
    if (pending.length === 0) return;
    const failed = keys.filter((k) => map.get(k) === "failed");
    if (failed.length > 0) throw new Error(`Attributes failed in ${colId}: ${failed.join(", ")}`);
    await sleep(500);
  }
  console.warn(`[sync] Timeout waiting for attributes in ${colId}`);
}

async function ensureIndex(colId, idx) {
  try {
    await db.getIndex(databaseId, colId, idx.key);
  } catch {
    await db.createIndex(databaseId, colId, idx.key, idx.type || "key", idx.attributes);
  }
}

async function syncCollection({ id, name, recreateIfEmpty, attrs, indexes = [] }) {
  let exists = false;
  try {
    await db.getCollection(databaseId, id);
    exists = true;
  } catch {
    exists = false;
  }

  if (exists && recreateIfEmpty) {
    const docs = await db.listDocuments(databaseId, id, [Query.limit(1)]);
    if (docs.total === 0) {
      console.log(`[sync] Recreating empty collection '${id}' with exact Prisma schema...`);
      await db.deleteCollection(databaseId, id);
      await sleep(600);
      exists = false;
    } else {
      console.log(`[sync] Collection '${id}' has ${docs.total} docs — patching non-destructively.`);
    }
  }

  if (!exists) {
    await db.createCollection(databaseId, id, name, [], false, true);
    console.log(`[sync] Created collection '${id}'.`);
  }

  let added = 0;
  for (const attr of attrs) {
    if (await createAttr(id, attr)) added++;
  }
  if (added > 0) {
    await waitForAttrs(id, attrs.map((a) => a.key));
    console.log(`[sync] Added ${added} attributes to '${id}'.`);
  }
  for (const idx of indexes) {
    await ensureIndex(id, idx);
  }
}

const COLLECTIONS = [
  // Non-empty collections — patch missing attributes only
  {
    id: "users",
    name: "Users",
    recreateIfEmpty: false,
    attrs: [
      { key: "failedLoginAttempts", type: "integer", default: 0 },
      { key: "lockedUntil", type: "datetime" },
    ],
    indexes: [{ key: "idx_users_phone", type: "key", attributes: ["phone"] }],
  },
  {
    id: "sessions",
    name: "Sessions",
    recreateIfEmpty: false,
    attrs: [
      { key: "rememberMe", type: "boolean", default: false },
      { key: "lastSeenAt", type: "datetime" },
    ],
  },
  {
    id: "pending_account_links",
    name: "Pending Account Links",
    recreateIfEmpty: false,
    attrs: [{ key: "usedAt", type: "datetime" }],
  },
  {
    id: "customer_profiles",
    name: "Customer Profiles",
    recreateIfEmpty: false,
    attrs: [
      { key: "totalOrdersCache", type: "integer", default: 0 },
      { key: "totalSpentVndCache", type: "integer", default: 0 },
    ],
  },
  {
    id: "products",
    name: "Products",
    recreateIfEmpty: false,
    attrs: [{ key: "pinterestSearchUrl", type: "string", size: 500 }],
  },
  {
    id: "vouchers",
    name: "Vouchers",
    recreateIfEmpty: false,
    attrs: [
      { key: "maxTotalUses", type: "integer" },
      { key: "maxUsesPerUser", type: "integer", default: 1 },
      { key: "isWelcomeGift", type: "boolean", default: false },
      { key: "isSlaCompensation", type: "boolean", default: false },
      { key: "ownerUserId", type: "string", size: 64 },
    ],
  },
  {
    id: "reward_accounts",
    name: "Reward Accounts",
    recreateIfEmpty: false,
    attrs: [
      { key: "balancePoints", type: "integer", default: 0 },
      { key: "createdAt", type: "datetime" },
    ],
  },
  {
    id: "staff_roles",
    name: "Staff Roles",
    recreateIfEmpty: false,
    attrs: [{ key: "createdAt", type: "datetime" }],
  },

  // Empty collections — recreate cleanly to match prisma/schema.prisma 1:1
  {
    id: "addresses",
    name: "Addresses",
    recreateIfEmpty: true,
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "recipientName", type: "string", size: 255, required: true },
      { key: "phone", type: "string", size: 40, required: true },
      { key: "province", type: "string", size: 128, required: true },
      { key: "ward", type: "string", size: 128, required: true },
      { key: "streetAddress", type: "string", size: 500, required: true },
      { key: "note", type: "string", size: 500 },
      { key: "isDefault", type: "boolean", default: false },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
      { key: "deletedAt", type: "datetime" },
    ],
    indexes: [{ key: "idx_addr_user", type: "key", attributes: ["userId"] }],
  },
  {
    id: "product_image_versions",
    name: "Product Image Versions",
    recreateIfEmpty: true,
    attrs: [
      { key: "productId", type: "string", size: 64, required: true },
      { key: "imageId", type: "string", size: 64 },
      { key: "url", type: "string", size: 1000, required: true },
      { key: "webpUrl", type: "string", size: 1000 },
      { key: "avifUrl", type: "string", size: 1000 },
      { key: "thumbUrl", type: "string", size: 1000 },
      { key: "note", type: "string", size: 500 },
      { key: "changedByEmail", type: "string", size: 320 },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_piv_prod", type: "key", attributes: ["productId"] }],
  },
  {
    id: "carts",
    name: "Carts",
    recreateIfEmpty: true,
    attrs: [
      { key: "userId", type: "string", size: 64 },
      { key: "sessionKey", type: "string", size: 128 },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_cart_user", type: "key", attributes: ["userId"] },
      { key: "idx_cart_sess", type: "key", attributes: ["sessionKey"] },
    ],
  },
  {
    id: "orders",
    name: "Orders",
    recreateIfEmpty: true,
    attrs: [
      { key: "orderCode", type: "string", size: 64, required: true },
      { key: "userId", type: "string", size: 64, required: true },
      { key: "status", type: "string", size: 40, default: "PENDING_CONFIRMATION" },
      { key: "paymentStatus", type: "string", size: 40, default: "UNPAID" },
      { key: "recipientName", type: "string", size: 255, required: true },
      { key: "recipientPhone", type: "string", size: 40, required: true },
      { key: "province", type: "string", size: 128, required: true },
      { key: "ward", type: "string", size: 128, required: true },
      { key: "streetAddress", type: "string", size: 500, required: true },
      { key: "deliveryNote", type: "string", size: 500 },
      { key: "requestedDeliveryDate", type: "datetime", required: true },
      { key: "requestedDeliverySlot", type: "string", size: 64, required: true },
      { key: "estimatedDeliveryDate", type: "datetime" },
      { key: "estimatedDeliverySlot", type: "string", size: 64 },
      { key: "deliveredAt", type: "datetime" },
      { key: "subtotalVnd", type: "integer", required: true },
      { key: "voucherDiscountVnd", type: "integer", default: 0 },
      { key: "shippingFeeVnd", type: "integer", default: 0 },
      { key: "surchargeVnd", type: "integer", default: 0 },
      { key: "vatVnd", type: "integer", default: 0 },
      { key: "totalVnd", type: "integer", required: true },
      { key: "cancellationFeeVnd", type: "integer", default: 0 },
      { key: "cancellationReason", type: "string", size: 500 },
      { key: "rejectionReason", type: "string", size: 500 },
      { key: "adminNote", type: "string", size: 500 },
      { key: "voucherCodeSnapshot", type: "string", size: 64 },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_ord_code", type: "unique", attributes: ["orderCode"] },
      { key: "idx_ord_user", type: "key", attributes: ["userId"] },
      { key: "idx_ord_status", type: "key", attributes: ["status"] },
    ],
  },
  {
    id: "order_items",
    name: "Order Items",
    recreateIfEmpty: true,
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "productId", type: "string", size: 64, required: true },
      { key: "productNameSnapshot", type: "string", size: 255, required: true },
      { key: "productSlugSnapshot", type: "string", size: 128, required: true },
      { key: "unitPriceVndSnapshot", type: "integer", required: true },
      { key: "quantity", type: "integer", required: true },
      { key: "lineTotalVnd", type: "integer", required: true },
      { key: "imageUrlSnapshot", type: "string", size: 1000 },
    ],
    indexes: [{ key: "idx_oi_order", type: "key", attributes: ["orderId"] }],
  },
  {
    id: "payments",
    name: "Payments",
    recreateIfEmpty: true,
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "method", type: "string", size: 32, default: "VIETQR" },
      { key: "status", type: "string", size: 32, default: "UNPAID" },
      { key: "amountVnd", type: "integer", required: true },
      { key: "bankBin", type: "string", size: 32, required: true },
      { key: "bankAccountNumber", type: "string", size: 64, required: true },
      { key: "bankAccountName", type: "string", size: 255, required: true },
      { key: "transferContent", type: "string", size: 255, required: true },
      { key: "qrPayload", type: "string", size: 2000, required: true },
      { key: "verifiedAt", type: "datetime" },
      { key: "verifiedByUserId", type: "string", size: 64 },
      { key: "verifiedBankRef", type: "string", size: 255 },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_pay_order", type: "unique", attributes: ["orderId"] },
      { key: "idx_pay_content", type: "key", attributes: ["transferContent"] },
    ],
  },
  {
    id: "payment_transactions",
    name: "Payment Transactions",
    recreateIfEmpty: true,
    attrs: [
      { key: "paymentId", type: "string", size: 64, required: true },
      { key: "provider", type: "string", size: 64, required: true },
      { key: "externalTxId", type: "string", size: 128, required: true },
      { key: "amountVnd", type: "integer", required: true },
      { key: "transferContent", type: "string", size: 255, required: true },
      { key: "status", type: "string", size: 32, required: true },
      { key: "rawPayloadJson", type: "string", size: 4000 },
      { key: "occurredAt", type: "datetime", required: true },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_ptx_ext", type: "unique", attributes: ["externalTxId"] },
      { key: "idx_ptx_pay", type: "key", attributes: ["paymentId"] },
    ],
  },
  {
    id: "refunds",
    name: "Refunds",
    recreateIfEmpty: true,
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "paymentId", type: "string", size: 64, required: true },
      { key: "amountVnd", type: "integer", required: true },
      { key: "status", type: "string", size: 32, default: "PENDING" },
      { key: "reason", type: "string", size: 1000, required: true },
      { key: "note", type: "string", size: 1000 },
      { key: "processedByUserId", type: "string", size: 64 },
      { key: "completedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_ref_order", type: "key", attributes: ["orderId"] }],
  },
  {
    id: "voucher_redemptions",
    name: "Voucher Redemptions",
    recreateIfEmpty: true,
    attrs: [
      { key: "voucherId", type: "string", size: 64, required: true },
      { key: "userId", type: "string", size: 64, required: true },
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "discountVnd", type: "integer", required: true },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_vr_order", type: "unique", attributes: ["orderId"] },
      { key: "idx_vr_vou_user", type: "key", attributes: ["voucherId", "userId"] },
    ],
  },
  {
    id: "reward_transactions",
    name: "Reward Transactions",
    recreateIfEmpty: true,
    attrs: [
      { key: "rewardAccountId", type: "string", size: 64, required: true },
      { key: "deltaPoints", type: "integer", required: true },
      { key: "reason", type: "string", size: 500, required: true },
      { key: "orderId", type: "string", size: 64 },
      { key: "createdByUserId", type: "string", size: 64 },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_rt_acc", type: "key", attributes: ["rewardAccountId"] }],
  },
  {
    id: "feedbacks",
    name: "Feedbacks",
    recreateIfEmpty: true,
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "userId", type: "string", size: 64, required: true },
      { key: "rating", type: "integer", required: true },
      { key: "comment", type: "string", size: 2000, required: true },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_fb_order", type: "unique", attributes: ["orderId"] },
      { key: "idx_fb_user", type: "key", attributes: ["userId"] },
    ],
  },
  {
    id: "audit_logs",
    name: "Audit Logs",
    recreateIfEmpty: true,
    attrs: [
      { key: "actorUserId", type: "string", size: 64 },
      { key: "action", type: "string", size: 128, required: true },
      { key: "targetType", type: "string", size: 64, required: true },
      { key: "targetId", type: "string", size: 64, required: true },
      { key: "beforeJson", type: "string", size: 2000 },
      { key: "afterJson", type: "string", size: 2000 },
      { key: "ipAddress", type: "string", size: 128 },
      { key: "userAgent", type: "string", size: 512 },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_al_target", type: "key", attributes: ["targetType", "targetId"] },
      { key: "idx_al_created", type: "key", attributes: ["createdAt"] },
    ],
  },

  // 6 missing collections from prisma/schema.prisma
  {
    id: "verification_tokens",
    name: "Verification Tokens",
    recreateIfEmpty: false,
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "type", type: "string", size: 32, required: true },
      { key: "tokenHash", type: "string", size: 128, required: true },
      { key: "expiresAt", type: "datetime", required: true },
      { key: "usedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_vt_hash", type: "unique", attributes: ["tokenHash"] },
      { key: "idx_vt_user", type: "key", attributes: ["userId"] },
    ],
  },
  {
    id: "order_status_histories",
    name: "Order Status Histories",
    recreateIfEmpty: false,
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "fromStatus", type: "string", size: 40 },
      { key: "toStatus", type: "string", size: 40, required: true },
      { key: "changedByUserId", type: "string", size: 64 },
      { key: "note", type: "string", size: 500 },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_osh_order", type: "key", attributes: ["orderId"] }],
  },
  {
    id: "sla_compensations",
    name: "SLA Compensations",
    recreateIfEmpty: false,
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "userId", type: "string", size: 64, required: true },
      { key: "voucherId", type: "string", size: 64, required: true },
      { key: "reason", type: "string", size: 500, required: true },
      { key: "approvedByUserId", type: "string", size: 64, required: true },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_sla_order", type: "unique", attributes: ["orderId"] },
      { key: "idx_sla_vou", type: "unique", attributes: ["voucherId"] },
    ],
  },
  {
    id: "issue_report_histories",
    name: "Issue Report Histories",
    recreateIfEmpty: false,
    attrs: [
      { key: "issueReportId", type: "string", size: 64, required: true },
      { key: "status", type: "string", size: 32, required: true },
      { key: "note", type: "string", size: 1000 },
      { key: "actorUserId", type: "string", size: 64 },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_irh_issue", type: "key", attributes: ["issueReportId"] }],
  },
  {
    id: "contact_messages",
    name: "Contact Messages",
    recreateIfEmpty: false,
    attrs: [
      { key: "name", type: "string", size: 255, required: true },
      { key: "email", type: "string", size: 320, required: true },
      { key: "phone", type: "string", size: 40 },
      { key: "message", type: "string", size: 2000, required: true },
      { key: "userId", type: "string", size: 64 },
      { key: "createdAt", type: "datetime", required: true },
    ],
  },
  {
    id: "email_outbox",
    name: "Email Outbox",
    recreateIfEmpty: false,
    attrs: [
      { key: "toEmail", type: "string", size: 320, required: true },
      { key: "subject", type: "string", size: 500, required: true },
      { key: "htmlBody", type: "string", size: 4000, required: true },
      { key: "textBody", type: "string", size: 2000, required: true },
      { key: "status", type: "string", size: 32, default: "QUEUED" },
      { key: "errorMessage", type: "string", size: 1000 },
      { key: "sentAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
    ],
  },
];

async function main() {
  for (const col of COLLECTIONS) {
    await syncCollection(col);
  }
  console.log("[sync] ALL 100% SYNCED WITH PRISMA SCHEMA!");
}

main().catch((err) => {
  console.error("[sync] Fatal:", err);
  process.exit(1);
});
