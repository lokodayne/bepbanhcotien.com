import { Client, Databases, ID, Query } from "node-appwrite";

const COLLECTION_MAP = {
  user: "users",
  rateLimitBucket: "rate_limit_entries",
  authAccount: "auth_accounts",
  pendingAccountLink: "pending_account_links",
  customerProfile: "customer_profiles",
  address: "addresses",
  session: "sessions",
  passwordResetToken: "password_reset_tokens",
  productCategory: "product_categories",
  product: "products",
  inventory: "inventories",
  productImage: "product_images",
  productImageVersion: "product_image_versions",
  cart: "carts",
  cartItem: "cart_items",
  order: "orders",
  orderItem: "order_items",
  payment: "payments",
  paymentTransaction: "payment_transactions",
  refund: "refunds",
  voucher: "vouchers",
  voucherRedemption: "voucher_redemptions",
  welcomeGiftGrant: "welcome_gift_grants",
  rewardAccount: "reward_accounts",
  rewardTransaction: "reward_transactions",
  notification: "notifications",
  notificationPreference: "notification_preferences",
  pushSubscription: "push_subscriptions",
  feedback: "feedbacks",
  issueReport: "issue_reports",
  staffRole: "staff_roles",
  auditLog: "audit_logs",
  storeSettings: "store_settings",
  deliveryConfiguration: "delivery_configurations",
} as const;

type ModelName = keyof typeof COLLECTION_MAP;

const DATE_FIELDS = new Set([
  "emailVerifiedAt",
  "deletedAt",
  "lastLoginAt",
  "createdAt",
  "updatedAt",
  "expiresAt",
  "revokedAt",
  "usedAt",
  "approvedAt",
  "requestedDeliveryDate",
  "estimatedDeliveryDate",
  "deliveredAt",
  "verifiedAt",
  "transactedAt",
  "processedAt",
  "startsAt",
  "grantedAt",
  "readAt",
  "resolvedAt",
  "resetAt",
]);

const NO_CREATED_AT = new Set(["inventory", "rewardAccount", "notificationPreference", "staffRole", "storeSettings", "deliveryConfiguration", "rateLimitBucket", "welcomeGiftGrant"]);
const NO_UPDATED_AT = new Set(["session", "passwordResetToken", "productImageVersion", "paymentTransaction", "voucherRedemption", "welcomeGiftGrant", "rewardTransaction", "notification", "pushSubscription", "feedback", "staffRole", "auditLog", "authAccount", "pendingAccountLink", "orderItem", "rateLimitBucket"]);

function getAppwrite() {
  const endpoint = process.env.APPWRITE_ENDPOINT || "https://sgp.cloud.appwrite.io/v1";
  const projectId = process.env.APPWRITE_PROJECT_ID || "";
  const apiKey = process.env.APPWRITE_API_KEY || "";
  const databaseId = process.env.APPWRITE_DATABASE_ID || "bepbanh";
  const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
  return { db: new Databases(client), databaseId };
}

function fromDoc(doc: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { id: doc.$id };
  for (const [k, v] of Object.entries(doc)) {
    if (k.startsWith("$")) continue;
    if (DATE_FIELDS.has(k) && typeof v === "string" && v) {
      out[k] = new Date(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

function toDocData(model: ModelName, data: Record<string, unknown>, isCreate = false): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const nowIso = new Date().toISOString();
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || k === "id") continue;
    if (v instanceof Date) {
      out[k] = v.toISOString();
    } else if (v && typeof v === "object" && "increment" in (v as Record<string, unknown>)) {
      // handled by caller if needed
      continue;
    } else {
      out[k] = v;
    }
  }
  if (isCreate && out.createdAt === undefined && !NO_CREATED_AT.has(model)) out.createdAt = nowIso;
  if (isCreate && model === "welcomeGiftGrant" && out.grantedAt === undefined) out.grantedAt = nowIso;
  if (out.updatedAt === undefined && !NO_UPDATED_AT.has(model)) out.updatedAt = nowIso;
  return out;
}

function matchWhere(row: Record<string, unknown>, where?: Record<string, unknown>): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === "AND" && Array.isArray(cond)) {
      if (!cond.every((c) => matchWhere(row, c as Record<string, unknown>))) return false;
      continue;
    }
    if (key === "OR" && Array.isArray(cond)) {
      if (!cond.some((c) => matchWhere(row, c as Record<string, unknown>))) return false;
      continue;
    }
    if (key === "NOT") {
      if (matchWhere(row, cond as Record<string, unknown>)) return false;
      continue;
    }

    const val = row[key];
    if (cond === null) {
      if (val !== null && val !== undefined) return false;
      continue;
    }
    if (typeof cond !== "object" || cond instanceof Date) {
      const a = val instanceof Date ? val.getTime() : val;
      const b = cond instanceof Date ? cond.getTime() : cond;
      if (a !== b) return false;
      continue;
    }

    const c = cond as Record<string, unknown>;
    if ("in" in c && Array.isArray(c.in)) {
      if (!c.in.includes(val)) return false;
    }
    if ("notIn" in c && Array.isArray(c.notIn)) {
      if (c.notIn.includes(val)) return false;
    }
    if ("not" in c) {
      if (c.not === null) {
        if (val === null || val === undefined) return false;
      } else if (val === c.not) {
        return false;
      }
    }
    if ("contains" in c && typeof c.contains === "string") {
      const hay = String(val ?? "");
      const needle = c.contains;
      if (c.mode === "insensitive") {
        if (!hay.toLowerCase().includes(needle.toLowerCase())) return false;
      } else if (!hay.includes(needle)) {
        return false;
      }
    }
    if ("gt" in c) {
      const a = val instanceof Date ? val.getTime() : Number(val);
      const b = c.gt instanceof Date ? c.gt.getTime() : Number(c.gt);
      if (!(a > b)) return false;
    }
    if ("gte" in c) {
      const a = val instanceof Date ? val.getTime() : Number(val);
      const b = c.gte instanceof Date ? c.gte.getTime() : Number(c.gte);
      if (!(a >= b)) return false;
    }
    if ("lt" in c) {
      const a = val instanceof Date ? val.getTime() : Number(val);
      const b = c.lt instanceof Date ? c.lt.getTime() : Number(c.lt);
      if (!(a < b)) return false;
    }
    if ("lte" in c) {
      const a = val instanceof Date ? val.getTime() : Number(val);
      const b = c.lte instanceof Date ? c.lte.getTime() : Number(c.lte);
      if (!(a <= b)) return false;
    }
  }
  return true;
}

function sortRows(rows: Record<string, unknown>[], orderBy?: unknown): Record<string, unknown>[] {
  if (!orderBy) return rows;
  const specs = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((a, b) => {
    for (const spec of specs) {
      for (const [k, dir] of Object.entries(spec as Record<string, string>)) {
        const av = a[k] instanceof Date ? (a[k] as Date).getTime() : a[k];
        const bv = b[k] instanceof Date ? (b[k] as Date).getTime() : b[k];
        if (av === bv) continue;
        const cmp = (av as number | string) > (bv as number | string) ? 1 : -1;
        return dir === "desc" ? -cmp : cmp;
      }
    }
    return 0;
  });
}

async function listAll(model: ModelName): Promise<Record<string, unknown>[]> {
  const { db, databaseId } = getAppwrite();
  const colId = COLLECTION_MAP[model];
  const res = await db.listDocuments(databaseId, colId, [Query.limit(500)]);
  return res.documents.map((d) => fromDoc(d as unknown as Record<string, unknown>));
}

async function hydrateIncludes(
  model: ModelName,
  rows: Record<string, unknown>[],
  include?: Record<string, unknown>
): Promise<Record<string, unknown>[]> {
  if (!include || rows.length === 0) return rows;

  const attach = async (
    relName: string,
    targetModel: ModelName,
    fkField: string,
    isMany: boolean,
    localField = "id"
  ) => {
    if (!include[relName]) return;
    const all = await listAll(targetModel);
    const subCfg = typeof include[relName] === "object" ? (include[relName] as Record<string, unknown>) : {};
    for (const row of rows) {
      let matched = all.filter((r) => r[fkField] === row[localField]);
      if (subCfg.where) matched = matched.filter((r) => matchWhere(r, subCfg.where as Record<string, unknown>));
      if (subCfg.orderBy) matched = sortRows(matched, subCfg.orderBy);
      if (typeof subCfg.take === "number") matched = matched.slice(0, subCfg.take);
      if (subCfg.include) matched = await hydrateIncludes(targetModel, matched, subCfg.include as Record<string, unknown>);
      row[relName] = isMany ? matched : matched[0] ?? null;
    }
  };

  if (model === "product") {
    await attach("category", "productCategory", "id", false, "categoryId");
    await attach("inventory", "inventory", "productId", false);
    await attach("images", "productImage", "productId", true);
    await attach("imageVersions", "productImageVersion", "productId", true);
  } else if (model === "authAccount") {
    await attach("user", "user", "id", false, "userId");
  } else if (model === "user") {
    await attach("profile", "customerProfile", "userId", false);
    await attach("rewardAccount", "rewardAccount", "userId", false);
    await attach("addresses", "address", "userId", true);
    await attach("orders", "order", "userId", true);
  } else if (model === "cart") {
    await attach("items", "cartItem", "cartId", true);
  } else if (model === "cartItem") {
    await attach("product", "product", "id", false, "productId");
  } else if (model === "order") {
    await attach("items", "orderItem", "orderId", true);
    await attach("payment", "payment", "orderId", false);
    await attach("refunds", "refund", "orderId", true);
    await attach("feedback", "feedback", "orderId", false);
    await attach("issueReports", "issueReport", "orderId", true);
    await attach("user", "user", "id", false, "userId");
  } else if (model === "payment") {
    await attach("transactions", "paymentTransaction", "paymentId", true);
    await attach("order", "order", "id", false, "orderId");
  } else if (model === "rewardAccount") {
    await attach("transactions", "rewardTransaction", "accountId", true);
  }

  return rows;
}

function createModelDelegate(model: ModelName) {
  const colId = COLLECTION_MAP[model];

  const findMany = async (args: Record<string, unknown> = {}) => {
    let rows = await listAll(model);
    if (args.where) rows = rows.filter((r) => matchWhere(r, args.where as Record<string, unknown>));
    if (args.orderBy) rows = sortRows(rows, args.orderBy);
    if (typeof args.skip === "number") rows = rows.slice(args.skip);
    if (typeof args.take === "number") rows = rows.slice(0, args.take);
    if (args.include) rows = await hydrateIncludes(model, rows, args.include as Record<string, unknown>);
    return rows;
  };

  const findFirst = async (args: Record<string, unknown> = {}) => {
    const rows = await findMany({ ...args, take: 1 });
    return rows[0] ?? null;
  };

  const findUnique = async (args: Record<string, unknown> = {}) => {
    const where = (args.where || {}) as Record<string, unknown>;
    // Support compound unique keys like { cartId_productId: { cartId, productId } }
    const flatWhere: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(where)) {
      if (v && typeof v === "object" && !(v instanceof Date) && k.includes("_")) {
        Object.assign(flatWhere, v);
      } else {
        flatWhere[k] = v;
      }
    }
    return findFirst({ ...args, where: flatWhere });
  };

  const create = async (args: { data: Record<string, unknown>; include?: Record<string, unknown> }) => {
    const { db, databaseId } = getAppwrite();
    const docId = (args.data.id as string) || ID.unique();
    const payload = toDocData(model, args.data, true);
    const created = await db.createDocument(databaseId, colId, docId, payload);
    const row = fromDoc(created as unknown as Record<string, unknown>);
    if (args.include) {
      await hydrateIncludes(model, [row], args.include);
    }
    return row;
  };

  const update = async (args: { where: Record<string, unknown>; data: Record<string, unknown>; include?: Record<string, unknown> }) => {
    const existing = await findUnique({ where: args.where });
    if (!existing) throw new Error(`Record not found in ${colId}`);
    const { db, databaseId } = getAppwrite();
    const payload = toDocData(model, args.data, false);
    // Handle { increment: N } / { decrement: N }
    for (const [k, v] of Object.entries(args.data)) {
      if (v && typeof v === "object" && !(v instanceof Date)) {
        const obj = v as Record<string, number>;
        if (typeof obj.increment === "number") payload[k] = Number(existing[k] || 0) + obj.increment;
        if (typeof obj.decrement === "number") payload[k] = Number(existing[k] || 0) - obj.decrement;
      }
    }
    const updated = await db.updateDocument(databaseId, colId, String(existing.id), payload);
    const row = fromDoc(updated as unknown as Record<string, unknown>);
    if (args.include) await hydrateIncludes(model, [row], args.include);
    return row;
  };

  const updateMany = async (args: { where?: Record<string, unknown>; data: Record<string, unknown> }) => {
    const rows = await findMany({ where: args.where });
    const { db, databaseId } = getAppwrite();
    const payload = toDocData(model, args.data, false);
    for (const r of rows) {
      await db.updateDocument(databaseId, colId, String(r.id), payload);
    }
    return { count: rows.length };
  };

  const upsert = async (args: { where: Record<string, unknown>; create: Record<string, unknown>; update: Record<string, unknown> }) => {
    const existing = await findUnique({ where: args.where });
    if (existing) {
      return update({ where: { id: existing.id }, data: args.update });
    }
    return create({ data: args.create });
  };

  const del = async (args: { where: Record<string, unknown> }) => {
    const existing = await findUnique({ where: args.where });
    if (!existing) throw new Error(`Record not found in ${colId}`);
    const { db, databaseId } = getAppwrite();
    await db.deleteDocument(databaseId, colId, String(existing.id));
    return existing;
  };

  const deleteMany = async (args: { where?: Record<string, unknown> } = {}) => {
    const rows = await findMany({ where: args.where });
    const { db, databaseId } = getAppwrite();
    for (const r of rows) {
      await db.deleteDocument(databaseId, colId, String(r.id));
    }
    return { count: rows.length };
  };

  const count = async (args: { where?: Record<string, unknown> } = {}) => {
    const rows = await findMany({ where: args.where });
    return rows.length;
  };

  const aggregate = async (args: { where?: Record<string, unknown>; _sum?: Record<string, boolean> } = {}) => {
    const rows = await findMany({ where: args.where });
    const _sum: Record<string, number> = {};
    if (args._sum) {
      for (const field of Object.keys(args._sum)) {
        _sum[field] = rows.reduce((acc, r) => acc + Number(r[field] || 0), 0);
      }
    }
    return { _sum };
  };

  return {
    findMany,
    findFirst,
    findUnique,
    create,
    update,
    updateMany,
    upsert,
    delete: del,
    deleteMany,
    count,
    aggregate,
  };
}

export const appwritePrisma = new Proxy(
  {
    $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> => {
      return fn(appwritePrisma);
    },
    $connect: async () => {},
    $disconnect: async () => {},
  } as Record<string, unknown>,
  {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      if (prop in COLLECTION_MAP) {
        const delegate = createModelDelegate(prop as ModelName);
        target[prop] = delegate;
        return delegate;
      }
      return undefined;
    },
  }
);
