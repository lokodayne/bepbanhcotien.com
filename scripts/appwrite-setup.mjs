import "dotenv/config";
import { Client, Databases } from "node-appwrite";

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.APPWRITE_DATABASE_ID || "bepbanh";

if (!endpoint || !projectId || !apiKey) {
  console.error("Missing APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, or APPWRITE_API_KEY in .env");
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const db = new Databases(client);

const IndexType = { Key: "key", Unique: "unique" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ensureDatabase() {
  try {
    await db.get(databaseId);
    console.log(`[appwrite] Database '${databaseId}' already exists.`);
  } catch {
    await db.create(databaseId, "Bep Banh Co Tien");
    console.log(`[appwrite] Created database '${databaseId}'.`);
  }
}

async function ensureCollection(id, name) {
  try {
    await db.getCollection(databaseId, id);
  } catch {
    await db.createCollection(databaseId, id, name, [], false, true);
    console.log(`[appwrite] Created collection '${id}'.`);
  }
}

async function ensureAttr(colId, attr) {
  try {
    await db.getAttribute(databaseId, colId, attr.key);
    return false;
  } catch {
    const req = Boolean(attr.required);
    if (attr.type === "string") {
      await db.createStringAttribute(
        databaseId,
        colId,
        attr.key,
        attr.size || 255,
        req,
        req ? undefined : (attr.default ?? null),
        Boolean(attr.array)
      );
    } else if (attr.type === "integer") {
      await db.createIntegerAttribute(
        databaseId,
        colId,
        attr.key,
        req,
        attr.min,
        attr.max,
        req ? undefined : (attr.default ?? null),
        Boolean(attr.array)
      );
    } else if (attr.type === "float") {
      await db.createFloatAttribute(
        databaseId,
        colId,
        attr.key,
        req,
        attr.min,
        attr.max,
        req ? undefined : (attr.default ?? null),
        Boolean(attr.array)
      );
    } else if (attr.type === "boolean") {
      await db.createBooleanAttribute(
        databaseId,
        colId,
        attr.key,
        req,
        req ? undefined : (attr.default ?? null),
        Boolean(attr.array)
      );
    } else if (attr.type === "datetime") {
      await db.createDatetimeAttribute(
        databaseId,
        colId,
        attr.key,
        req,
        req ? undefined : (attr.default ?? null),
        Boolean(attr.array)
      );
    }
    return true;
  }
}

async function waitForAttributes(colId, keys) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const list = await db.listAttributes(databaseId, colId);
    const map = new Map(list.attributes.map((a) => [a.key, a.status]));
    const pending = keys.filter((k) => map.get(k) !== "available");
    if (pending.length === 0) return;
    await sleep(600);
  }
  console.warn(`[appwrite] Warning: some attributes in '${colId}' still processing.`);
}

async function ensureIndex(colId, idx) {
  try {
    await db.getIndex(databaseId, colId, idx.key);
  } catch {
    await db.createIndex(
      databaseId,
      colId,
      idx.key,
      idx.type || IndexType.Key,
      idx.attributes,
      idx.orders
    );
  }
}

const SCHEMA = [
  {
    id: "users",
    name: "Users",
    attrs: [
      { key: "email", type: "string", size: 320, required: true },
      { key: "passwordHash", type: "string", size: 512 },
      { key: "googleId", type: "string", size: 128 },
      { key: "name", type: "string", size: 255, required: true },
      { key: "avatarUrl", type: "string", size: 1000 },
      { key: "phone", type: "string", size: 40 },
      { key: "role", type: "string", size: 32, default: "CUSTOMER" },
      { key: "status", type: "string", size: 32, default: "ACTIVE" },
      { key: "emailVerifiedAt", type: "datetime" },
      { key: "mustChangePassword", type: "boolean", default: false },
      { key: "totpEnabled", type: "boolean", default: false },
      { key: "totpSecret", type: "string", size: 255 },
      { key: "deletedAt", type: "datetime" },
      { key: "lastLoginAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_users_email", type: IndexType.Unique, attributes: ["email"] },
      { key: "idx_users_googleId", type: IndexType.Key, attributes: ["googleId"] },
      { key: "idx_users_role_status", type: IndexType.Key, attributes: ["role", "status"] },
    ],
  },
  {
    id: "customer_profiles",
    name: "Customer Profiles",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "language", type: "string", size: 16, default: "vi" },
      { key: "appearance", type: "string", size: 16, default: "light" },
      { key: "totalOrders", type: "integer", default: 0 },
      { key: "totalSpentVnd", type: "integer", default: 0 },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_cp_userId", type: IndexType.Unique, attributes: ["userId"] }],
  },
  {
    id: "addresses",
    name: "Addresses",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "recipientName", type: "string", size: 255, required: true },
      { key: "phone", type: "string", size: 40, required: true },
      { key: "province", type: "string", size: 128, required: true },
      { key: "ward", type: "string", size: 128, required: true },
      { key: "streetDetail", type: "string", size: 500, required: true },
      { key: "deliveryNote", type: "string", size: 500 },
      { key: "isDefault", type: "boolean", default: false },
      { key: "deletedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_addr_userId", type: IndexType.Key, attributes: ["userId"] }],
  },
  {
    id: "sessions",
    name: "Sessions",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "tokenHash", type: "string", size: 128, required: true },
      { key: "userAgent", type: "string", size: 512 },
      { key: "ipAddress", type: "string", size: 128 },
      { key: "expiresAt", type: "datetime", required: true },
      { key: "revokedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_sess_tokenHash", type: IndexType.Unique, attributes: ["tokenHash"] },
      { key: "idx_sess_userId", type: IndexType.Key, attributes: ["userId"] },
    ],
  },
  {
    id: "password_reset_tokens",
    name: "Password Reset Tokens",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "tokenHash", type: "string", size: 128, required: true },
      { key: "expiresAt", type: "datetime", required: true },
      { key: "usedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_prt_tokenHash", type: IndexType.Unique, attributes: ["tokenHash"] },
      { key: "idx_prt_userId", type: IndexType.Key, attributes: ["userId"] },
    ],
  },
  {
    id: "product_categories",
    name: "Product Categories",
    attrs: [
      { key: "slug", type: "string", size: 128, required: true },
      { key: "name", type: "string", size: 255, required: true },
      { key: "sortOrder", type: "integer", default: 0 },
      { key: "isVisible", type: "boolean", default: true },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_cat_slug", type: IndexType.Unique, attributes: ["slug"] }],
  },
  {
    id: "products",
    name: "Products",
    attrs: [
      { key: "categoryId", type: "string", size: 64, required: true },
      { key: "slug", type: "string", size: 128, required: true },
      { key: "name", type: "string", size: 255, required: true },
      { key: "priceVnd", type: "integer", required: true },
      { key: "description", type: "string", size: 2000 },
      { key: "isVisible", type: "boolean", default: true },
      { key: "isFeatured", type: "boolean", default: false },
      { key: "sortOrder", type: "integer", default: 0 },
      { key: "imageStatus", type: "string", size: 32, default: "PENDING_REVIEW" },
      { key: "deletedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_prod_slug", type: IndexType.Unique, attributes: ["slug"] },
      { key: "idx_prod_cat_sort", type: IndexType.Key, attributes: ["categoryId", "sortOrder"] },
    ],
  },
  {
    id: "inventories",
    name: "Inventories",
    attrs: [
      { key: "productId", type: "string", size: 64, required: true },
      { key: "stock", type: "integer", default: 20 },
      { key: "trackInventory", type: "boolean", default: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_inv_productId", type: IndexType.Unique, attributes: ["productId"] }],
  },
  {
    id: "product_images",
    name: "Product Images",
    attrs: [
      { key: "productId", type: "string", size: 64, required: true },
      { key: "url", type: "string", size: 1000, required: true },
      { key: "webpUrl", type: "string", size: 1000 },
      { key: "avifUrl", type: "string", size: 1000 },
      { key: "thumbUrl", type: "string", size: 1000 },
      { key: "sourceUrl", type: "string", size: 1000 },
      { key: "licenseInfo", type: "string", size: 500 },
      { key: "altText", type: "string", size: 500 },
      { key: "status", type: "string", size: 32, default: "PENDING_REVIEW" },
      { key: "isPrimary", type: "boolean", default: false },
      { key: "sortOrder", type: "integer", default: 0 },
      { key: "approvedById", type: "string", size: 64 },
      { key: "approvedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_pimg_productId", type: IndexType.Key, attributes: ["productId"] }],
  },
  {
    id: "product_image_versions",
    name: "Product Image Versions",
    attrs: [
      { key: "productId", type: "string", size: 64, required: true },
      { key: "url", type: "string", size: 1000, required: true },
      { key: "note", type: "string", size: 500 },
      { key: "createdById", type: "string", size: 64 },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_piv_productId", type: IndexType.Key, attributes: ["productId"] }],
  },
  {
    id: "carts",
    name: "Carts",
    attrs: [
      { key: "userId", type: "string", size: 64 },
      { key: "guestToken", type: "string", size: 128 },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_cart_userId", type: IndexType.Key, attributes: ["userId"] },
      { key: "idx_cart_guestToken", type: IndexType.Key, attributes: ["guestToken"] },
    ],
  },
  {
    id: "cart_items",
    name: "Cart Items",
    attrs: [
      { key: "cartId", type: "string", size: 64, required: true },
      { key: "productId", type: "string", size: 64, required: true },
      { key: "quantity", type: "integer", default: 1 },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_ci_cart_prod", type: IndexType.Unique, attributes: ["cartId", "productId"] },
    ],
  },
  {
    id: "orders",
    name: "Orders",
    attrs: [
      { key: "orderCode", type: "string", size: 64, required: true },
      { key: "userId", type: "string", size: 64, required: true },
      { key: "status", type: "string", size: 40, default: "PENDING_CONFIRMATION" },
      { key: "paymentStatus", type: "string", size: 40, default: "UNPAID" },
      { key: "subtotalVnd", type: "integer", required: true },
      { key: "voucherDiscountVnd", type: "integer", default: 0 },
      { key: "shippingFeeVnd", type: "integer", default: 0 },
      { key: "surchargeVnd", type: "integer", default: 0 },
      { key: "vatVnd", type: "integer", default: 0 },
      { key: "totalVnd", type: "integer", required: true },
      { key: "cancellationFeeVnd", type: "integer", default: 0 },
      { key: "refundAmountVnd", type: "integer", default: 0 },
      { key: "voucherId", type: "string", size: 64 },
      { key: "voucherCode", type: "string", size: 64 },
      { key: "recipientName", type: "string", size: 255, required: true },
      { key: "recipientPhone", type: "string", size: 40, required: true },
      { key: "shippingProvince", type: "string", size: 128, required: true },
      { key: "shippingWard", type: "string", size: 128, required: true },
      { key: "shippingDetail", type: "string", size: 500, required: true },
      { key: "deliveryNote", type: "string", size: 500 },
      { key: "requestedDeliveryDate", type: "datetime" },
      { key: "requestedDeliverySlot", type: "string", size: 64 },
      { key: "estimatedDeliveryDate", type: "datetime" },
      { key: "estimatedDeliverySlot", type: "string", size: 64 },
      { key: "deliveredAt", type: "datetime" },
      { key: "adminNote", type: "string", size: 1000 },
      { key: "rejectionReason", type: "string", size: 1000 },
      { key: "cancellationReason", type: "string", size: 1000 },
      { key: "isStoreFault", type: "boolean", default: false },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_ord_code", type: IndexType.Unique, attributes: ["orderCode"] },
      { key: "idx_ord_userId", type: IndexType.Key, attributes: ["userId"] },
      { key: "idx_ord_status", type: IndexType.Key, attributes: ["status"] },
    ],
  },
  {
    id: "order_items",
    name: "Order Items",
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "productId", type: "string", size: 64, required: true },
      { key: "productSlug", type: "string", size: 128, required: true },
      { key: "productName", type: "string", size: 255, required: true },
      { key: "productImageUrl", type: "string", size: 1000 },
      { key: "unitPriceVnd", type: "integer", required: true },
      { key: "quantity", type: "integer", required: true },
      { key: "lineTotalVnd", type: "integer", required: true },
    ],
    indexes: [{ key: "idx_oi_orderId", type: IndexType.Key, attributes: ["orderId"] }],
  },
  {
    id: "payments",
    name: "Payments",
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "method", type: "string", size: 32, default: "VIETQR" },
      { key: "status", type: "string", size: 32, default: "UNPAID" },
      { key: "amountVnd", type: "integer", required: true },
      { key: "bankName", type: "string", size: 255 },
      { key: "bankBin", type: "string", size: 32 },
      { key: "bankAccountNumber", type: "string", size: 64 },
      { key: "bankAccountName", type: "string", size: 255 },
      { key: "transferContent", type: "string", size: 255, required: true },
      { key: "qrImageUrl", type: "string", size: 1500 },
      { key: "qrPayload", type: "string", size: 2000 },
      { key: "verifiedById", type: "string", size: 64 },
      { key: "verifiedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_pay_orderId", type: IndexType.Unique, attributes: ["orderId"] },
      { key: "idx_pay_status", type: IndexType.Key, attributes: ["status"] },
    ],
  },
  {
    id: "payment_transactions",
    name: "Payment Transactions",
    attrs: [
      { key: "paymentId", type: "string", size: 64, required: true },
      { key: "externalTxId", type: "string", size: 128 },
      { key: "idempotencyKey", type: "string", size: 128, required: true },
      { key: "amountVnd", type: "integer", required: true },
      { key: "transferContent", type: "string", size: 255 },
      { key: "status", type: "string", size: 32, required: true },
      { key: "rawPayloadJson", type: "string", size: 10000 },
      { key: "transactedAt", type: "datetime", required: true },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_ptx_idemp", type: IndexType.Unique, attributes: ["idempotencyKey"] },
      { key: "idx_ptx_paymentId", type: IndexType.Key, attributes: ["paymentId"] },
    ],
  },
  {
    id: "refunds",
    name: "Refunds",
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "amountVnd", type: "integer", required: true },
      { key: "status", type: "string", size: 32, default: "PENDING" },
      { key: "reason", type: "string", size: 1000, required: true },
      { key: "note", type: "string", size: 1000 },
      { key: "externalRef", type: "string", size: 255 },
      { key: "processedById", type: "string", size: 64 },
      { key: "processedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_ref_orderId", type: IndexType.Key, attributes: ["orderId"] }],
  },
  {
    id: "vouchers",
    name: "Vouchers",
    attrs: [
      { key: "code", type: "string", size: 64, required: true },
      { key: "title", type: "string", size: 255, required: true },
      { key: "description", type: "string", size: 1000 },
      { key: "discountType", type: "string", size: 32, required: true },
      { key: "discountValue", type: "integer", required: true },
      { key: "maxDiscountVnd", type: "integer" },
      { key: "minOrderVnd", type: "integer", default: 0 },
      { key: "usageLimit", type: "integer" },
      { key: "usedCount", type: "integer", default: 0 },
      { key: "perUserLimit", type: "integer", default: 1 },
      { key: "assignedUserId", type: "string", size: 64 },
      { key: "source", type: "string", size: 32, default: "ADMIN_CREATED" },
      { key: "startsAt", type: "datetime", required: true },
      { key: "expiresAt", type: "datetime", required: true },
      { key: "isActive", type: "boolean", default: true },
      { key: "deletedAt", type: "datetime" },
      { key: "slaOrderId", type: "string", size: 64 },
      { key: "slaApprovedById", type: "string", size: 64 },
      { key: "slaReason", type: "string", size: 1000 },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_vou_code", type: IndexType.Unique, attributes: ["code"] },
      { key: "idx_vou_assignedUserId", type: IndexType.Key, attributes: ["assignedUserId"] },
    ],
  },
  {
    id: "voucher_redemptions",
    name: "Voucher Redemptions",
    attrs: [
      { key: "voucherId", type: "string", size: 64, required: true },
      { key: "userId", type: "string", size: 64, required: true },
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "discountVnd", type: "integer", required: true },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_vr_vou_user_ord", type: IndexType.Unique, attributes: ["voucherId", "userId", "orderId"] },
    ],
  },
  {
    id: "welcome_gift_grants",
    name: "Welcome Gift Grants",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "grantedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_wgg_userId", type: IndexType.Unique, attributes: ["userId"] }],
  },
  {
    id: "reward_accounts",
    name: "Reward Accounts",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "balance", type: "integer", default: 0 },
      { key: "lifetimeEarned", type: "integer", default: 0 },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_ra_userId", type: IndexType.Unique, attributes: ["userId"] }],
  },
  {
    id: "reward_transactions",
    name: "Reward Transactions",
    attrs: [
      { key: "accountId", type: "string", size: 64, required: true },
      { key: "delta", type: "integer", required: true },
      { key: "balanceAfter", type: "integer", required: true },
      { key: "reason", type: "string", size: 500, required: true },
      { key: "orderId", type: "string", size: 64 },
      { key: "actorId", type: "string", size: 64 },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_rt_accountId", type: IndexType.Key, attributes: ["accountId"] }],
  },
  {
    id: "notifications",
    name: "Notifications",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "type", type: "string", size: 64, required: true },
      { key: "title", type: "string", size: 255, required: true },
      { key: "body", type: "string", size: 2000, required: true },
      { key: "linkUrl", type: "string", size: 500 },
      { key: "isRead", type: "boolean", default: false },
      { key: "readAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_notif_userId", type: IndexType.Key, attributes: ["userId", "isRead"] }],
  },
  {
    id: "notification_preferences",
    name: "Notification Preferences",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "ordersEnabled", type: "boolean", default: true },
      { key: "paymentsEnabled", type: "boolean", default: true },
      { key: "vouchersEnabled", type: "boolean", default: true },
      { key: "rewardsEnabled", type: "boolean", default: true },
      { key: "storeNewsEnabled", type: "boolean", default: true },
      { key: "emailEnabled", type: "boolean", default: true },
      { key: "pushEnabled", type: "boolean", default: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_np_userId", type: IndexType.Unique, attributes: ["userId"] }],
  },
  {
    id: "push_subscriptions",
    name: "Push Subscriptions",
    attrs: [
      { key: "userId", type: "string", size: 64, required: true },
      { key: "endpoint", type: "string", size: 1000, required: true },
      { key: "p256dh", type: "string", size: 500, required: true },
      { key: "auth", type: "string", size: 500, required: true },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_ps_userId", type: IndexType.Key, attributes: ["userId"] }],
  },
  {
    id: "feedbacks",
    name: "Feedbacks",
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "userId", type: "string", size: 64, required: true },
      { key: "rating", type: "integer", required: true },
      { key: "sentiment", type: "string", size: 32, required: true },
      { key: "comment", type: "string", size: 2000, required: true },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [
      { key: "idx_fb_orderId", type: IndexType.Unique, attributes: ["orderId"] },
      { key: "idx_fb_userId", type: IndexType.Key, attributes: ["userId"] },
    ],
  },
  {
    id: "issue_reports",
    name: "Issue Reports",
    attrs: [
      { key: "orderId", type: "string", size: 64, required: true },
      { key: "userId", type: "string", size: 64, required: true },
      { key: "category", type: "string", size: 64, required: true },
      { key: "description", type: "string", size: 2000, required: true },
      { key: "attachmentUrl", type: "string", size: 1000 },
      { key: "status", type: "string", size: 32, default: "OPEN" },
      { key: "resolutionNote", type: "string", size: 1000 },
      { key: "resolvedById", type: "string", size: 64 },
      { key: "resolvedAt", type: "datetime" },
      { key: "createdAt", type: "datetime", required: true },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_ir_orderId", type: IndexType.Key, attributes: ["orderId"] }],
  },
  {
    id: "staff_roles",
    name: "Staff Roles",
    attrs: [
      { key: "code", type: "string", size: 32, required: true },
      { key: "name", type: "string", size: 128, required: true },
      { key: "description", type: "string", size: 500, required: true },
    ],
    indexes: [{ key: "idx_sr_code", type: IndexType.Unique, attributes: ["code"] }],
  },
  {
    id: "audit_logs",
    name: "Audit Logs",
    attrs: [
      { key: "actorId", type: "string", size: 64 },
      { key: "actorEmail", type: "string", size: 320 },
      { key: "action", type: "string", size: 128, required: true },
      { key: "targetType", type: "string", size: 64, required: true },
      { key: "targetId", type: "string", size: 64 },
      { key: "beforeJson", type: "string", size: 2000 },
      { key: "afterJson", type: "string", size: 2000 },
      { key: "ipAddress", type: "string", size: 128 },
      { key: "createdAt", type: "datetime", required: true },
    ],
    indexes: [{ key: "idx_al_createdAt", type: IndexType.Key, attributes: ["createdAt"] }],
  },
  {
    id: "store_settings",
    name: "Store Settings",
    attrs: [
      { key: "storeName", type: "string", size: 255, default: "Bếp Bánh Cô Tiên" },
      { key: "slogan", type: "string", size: 255, default: "Homemade Flavors" },
      { key: "logoUrl", type: "string", size: 500, default: "/brand/logo.png" },
      { key: "phone", type: "string", size: 40, default: "0989223122" },
      { key: "email", type: "string", size: 320, default: "admin@bepbanhcotien.com" },
      { key: "website", type: "string", size: 500, default: "" },
      { key: "address", type: "string", size: 500, default: "" },
      { key: "vatPercent", type: "float", default: 0 },
      { key: "cancellationFeeVnd", type: "integer", default: 0 },
      { key: "welcomeVoucherDays", type: "integer", default: 30 },
      { key: "slaCompensationDays", type: "integer", default: 30 },
      { key: "pointsPer10kVnd", type: "integer", default: 1 },
      { key: "bankName", type: "string", size: 255 },
      { key: "bankBin", type: "string", size: 32 },
      { key: "bankAccountNumber", type: "string", size: 64 },
      { key: "bankAccountName", type: "string", size: 255 },
      { key: "vietqrTemplate", type: "string", size: 64, default: "compact2" },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [],
  },
  {
    id: "delivery_configurations",
    name: "Delivery Configurations",
    attrs: [
      { key: "timezone", type: "string", size: 64, default: "Asia/Ho_Chi_Minh" },
      { key: "cutoffTime", type: "string", size: 16, default: "15:00" },
      { key: "nextDayStartTime", type: "string", size: 16, default: "14:00" },
      { key: "baseShippingFeeVnd", type: "integer", default: 25000 },
      { key: "surchargeVnd", type: "integer", default: 0 },
      { key: "slaGraceMinutes", type: "integer", default: 30 },
      { key: "deliverySlotsJson", type: "string", size: 1000, default: '["14:00 - 16:00","16:00 - 18:00","18:00 - 20:00"]' },
      { key: "updatedAt", type: "datetime", required: true },
    ],
    indexes: [],
  },
];

async function upsertDoc(colId, docId, data) {
  try {
    await db.getDocument(databaseId, colId, docId);
    return await db.updateDocument(databaseId, colId, docId, data);
  } catch {
    return await db.createDocument(databaseId, colId, docId, data);
  }
}

async function seedOfficialData() {
  const now = new Date().toISOString();

  await upsertDoc("store_settings", "default", {
    storeName: "Bếp Bánh Cô Tiên",
    slogan: "Homemade Flavors",
    logoUrl: "/brand/logo.png",
    phone: "0989223122",
    email: "admin@bepbanhcotien.com",
    website: process.env.APP_URL || "",
    address: "",
    vatPercent: 0,
    cancellationFeeVnd: 0,
    welcomeVoucherDays: 30,
    slaCompensationDays: 30,
    pointsPer10kVnd: 1,
    vietqrTemplate: "compact2",
    updatedAt: now,
  });

  await upsertDoc("delivery_configurations", "default", {
    timezone: "Asia/Ho_Chi_Minh",
    cutoffTime: "15:00",
    nextDayStartTime: "14:00",
    baseShippingFeeVnd: 25000,
    surchargeVnd: 0,
    slaGraceMinutes: 30,
    deliverySlotsJson: JSON.stringify(["14:00 - 16:00", "16:00 - 18:00", "18:00 - 20:00"]),
    updatedAt: now,
  });

  const roles = [
    { id: "FOUNDER", code: "FOUNDER", name: "Founder", description: "Toàn quyền hệ thống, cấu hình ngân hàng, nhân sự và bảo mật." },
    { id: "ADMIN", code: "ADMIN", name: "Admin", description: "Quản lý đơn hàng, thanh toán, sản phẩm, khách hàng và voucher." },
    { id: "STAFF", code: "STAFF", name: "Staff", description: "Xử lý đơn hàng và hỗ trợ phản hồi khách hàng." },
    { id: "CUSTOMER", code: "CUSTOMER", name: "Customer", description: "Khách hàng mua bánh và quản lý tài khoản cá nhân." },
  ];
  for (const r of roles) {
    await upsertDoc("staff_roles", r.id, { code: r.code, name: r.name, description: r.description });
  }

  const categories = [
    { id: "cat_banh_nuong", slug: "banh-nuong", name: "BÁNH NƯỚNG", sortOrder: 1 },
    { id: "cat_banh_kem", slug: "banh-kem", name: "BÁNH KEM", sortOrder: 2 },
    { id: "cat_mat_lanh", slug: "mat-lanh", name: "MÁT LÀNH", sortOrder: 3 },
  ];
  for (const c of categories) {
    await upsertDoc("product_categories", c.id, {
      slug: c.slug,
      name: c.name,
      sortOrder: c.sortOrder,
      isVisible: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  const products = [
    { cat: "cat_banh_nuong", slug: "banh-bo-thot-not-nuong", name: "Bánh Bò Thốt Nốt Nướng", priceVnd: 100000, description: "Ổ 500gr kèm nước cốt dừa", isFeatured: true, sortOrder: 1 },
    { cat: "cat_banh_nuong", slug: "castella-phomai", name: "Castella PhôMai", priceVnd: 90000, description: "Phô mai Cheddar & Parmesan", isFeatured: true, sortOrder: 2 },
    { cat: "cat_banh_nuong", slug: "bong-lan-trung-muoi", name: "Bông Lan Trứng Muối", priceVnd: 80000, description: "Phô mai, trứng muối, chà bông", isFeatured: true, sortOrder: 3 },
    { cat: "cat_banh_nuong", slug: "banh-mi-hoa-cuc", name: "Bánh Mì Hoa Cúc", priceVnd: 80000, description: "Ổ 300gr", isFeatured: false, sortOrder: 4 },
    { cat: "cat_banh_nuong", slug: "flan-gato", name: "Flan Gato", priceVnd: 50000, description: null, isFeatured: false, sortOrder: 5 },
    { cat: "cat_banh_nuong", slug: "cake-chuoi-healthy", name: "Cake Chuối Healthy", priceVnd: 60000, description: null, isFeatured: false, sortOrder: 6 },
    { cat: "cat_banh_nuong", slug: "cake-tao-hanh-nhan", name: "Cake Táo Hạnh Nhân", priceVnd: 70000, description: null, isFeatured: false, sortOrder: 7 },
    { cat: "cat_banh_kem", slug: "tiramisu", name: "Tiramisu", priceVnd: 80000, description: "Hộp 400ml", isFeatured: true, sortOrder: 8 },
    { cat: "cat_banh_kem", slug: "matchamisu", name: "Matchamisu", priceVnd: 80000, description: "Hộp 400ml", isFeatured: true, sortOrder: 9 },
    { cat: "cat_banh_kem", slug: "olong-nhan-lai", name: "Olong Nhãn Lài", priceVnd: 70000, description: "Hộp 400ml", isFeatured: true, sortOrder: 10 },
    { cat: "cat_mat_lanh", slug: "tau-hu-singapore", name: "Tàu Hủ Singapore", priceVnd: 13000, description: "Hộp 150ml", isFeatured: false, sortOrder: 11 },
    { cat: "cat_mat_lanh", slug: "sua-chua", name: "Sữa Chua", priceVnd: 12000, description: "Hộp 100ml", isFeatured: false, sortOrder: 12 },
    { cat: "cat_mat_lanh", slug: "sua-chua-pho-mai", name: "Sữa Chua Phô Mai", priceVnd: 12000, description: "Hộp 100ml", isFeatured: false, sortOrder: 13 },
    { cat: "cat_mat_lanh", slug: "sua-chua-to-yen", name: "Sữa Chua Tổ Yến", priceVnd: 40000, description: null, isFeatured: false, sortOrder: 14 },
  ];

  for (const p of products) {
    const prodId = `prod_${p.slug}`;
    await upsertDoc("products", prodId, {
      categoryId: p.cat,
      slug: p.slug,
      name: p.name,
      priceVnd: p.priceVnd,
      description: p.description,
      isVisible: true,
      isFeatured: p.isFeatured,
      sortOrder: p.sortOrder,
      imageStatus: "APPROVED",
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });
    await upsertDoc("inventories", `inv_${p.slug}`, {
      productId: prodId,
      stock: 20,
      trackInventory: true,
      updatedAt: now,
    });
    await upsertDoc("product_images", `img_${p.slug}`, {
      productId: prodId,
      url: `/media/products/${p.slug}/main.webp?v=2`,
      webpUrl: `/media/products/${p.slug}/main.webp?v=2`,
      avifUrl: `/media/products/${p.slug}/main.avif?v=2`,
      thumbUrl: `/media/products/${p.slug}/thumb.webp?v=2`,
      sourceUrl: null,
      licenseInfo: "Ảnh thực đơn Bếp Bánh Cô Tiên",
      altText: p.name,
      status: "APPROVED",
      isPrimary: true,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  console.log("[appwrite] Seeded StoreSettings, DeliveryConfiguration, 4 roles, 3 categories, and 14 products.");
}

async function main() {
  await ensureDatabase();
  for (const col of SCHEMA) {
    await ensureCollection(col.id, col.name);
    let createdAny = false;
    for (const attr of col.attrs) {
      const c = await ensureAttr(col.id, attr);
      if (c) createdAny = true;
    }
    if (createdAny) {
      await waitForAttributes(col.id, col.attrs.map((a) => a.key));
    }
    for (const idx of col.indexes) {
      await ensureIndex(col.id, idx);
    }
  }
  await seedOfficialData();
  console.log("[appwrite] ALL DONE!");
}

main().catch((err) => {
  console.error("[appwrite] Fatal error:", err);
  process.exit(1);
});
