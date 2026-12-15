import { Prisma } from "@prisma/client";
import { Client, Databases, ID, Query } from "node-appwrite";

const COLLECTION_MAP = {
  user: "users",
  authAccount: "auth_accounts",
  session: "sessions",
  verificationToken: "verification_tokens",
  pendingAccountLink: "pending_account_links",
  customerProfile: "customer_profiles",
  address: "addresses",
  productCategory: "product_categories",
  product: "products",
  productImage: "product_images",
  productImageVersion: "product_image_versions",
  inventory: "inventories",
  cart: "carts",
  cartItem: "cart_items",
  order: "orders",
  orderItem: "order_items",
  orderStatusHistory: "order_status_histories",
  payment: "payments",
  paymentTransaction: "payment_transactions",
  refund: "refunds",
  voucher: "vouchers",
  voucherRedemption: "voucher_redemptions",
  welcomeGiftGrant: "welcome_gift_grants",
  slaCompensation: "sla_compensations",
  rewardAccount: "reward_accounts",
  rewardTransaction: "reward_transactions",
  notification: "notifications",
  notificationPreference: "notification_preferences",
  pushSubscription: "push_subscriptions",
  feedback: "feedbacks",
  issueReport: "issue_reports",
  issueReportHistory: "issue_report_histories",
  contactMessage: "contact_messages",
  staffRole: "staff_roles",
  auditLog: "audit_logs",
  storeSettings: "store_settings",
  deliveryConfiguration: "delivery_configurations",
  emailOutbox: "email_outbox",
  rateLimitBucket: "rate_limit_entries",
} as const;

type ModelName = keyof typeof COLLECTION_MAP;

interface RelationSpec {
  target: ModelName;
  fk: string; // field on target
  localKey: string; // field on source
  isMany: boolean;
}

const RELATIONS: Record<ModelName, Record<string, RelationSpec>> = {
  user: {
    authAccounts: { target: "authAccount", fk: "userId", localKey: "id", isMany: true },
    sessions: { target: "session", fk: "userId", localKey: "id", isMany: true },
    verificationTokens: { target: "verificationToken", fk: "userId", localKey: "id", isMany: true },
    pendingAccountLinks: { target: "pendingAccountLink", fk: "userId", localKey: "id", isMany: true },
    customerProfile: { target: "customerProfile", fk: "userId", localKey: "id", isMany: false },
    profile: { target: "customerProfile", fk: "userId", localKey: "id", isMany: false },
    addresses: { target: "address", fk: "userId", localKey: "id", isMany: true },
    cart: { target: "cart", fk: "userId", localKey: "id", isMany: false },
    orders: { target: "order", fk: "userId", localKey: "id", isMany: true },
    rewardAccount: { target: "rewardAccount", fk: "userId", localKey: "id", isMany: false },
    voucherRedemptions: { target: "voucherRedemption", fk: "userId", localKey: "id", isMany: true },
    ownedVouchers: { target: "voucher", fk: "ownerUserId", localKey: "id", isMany: true },
    welcomeGiftGrant: { target: "welcomeGiftGrant", fk: "userId", localKey: "id", isMany: false },
    slaCompensations: { target: "slaCompensation", fk: "userId", localKey: "id", isMany: true },
    notifications: { target: "notification", fk: "userId", localKey: "id", isMany: true },
    notificationPreference: { target: "notificationPreference", fk: "userId", localKey: "id", isMany: false },
    pushSubscriptions: { target: "pushSubscription", fk: "userId", localKey: "id", isMany: true },
    feedbacks: { target: "feedback", fk: "userId", localKey: "id", isMany: true },
    issueReports: { target: "issueReport", fk: "userId", localKey: "id", isMany: true },
    auditLogs: { target: "auditLog", fk: "actorUserId", localKey: "id", isMany: true },
  },
  authAccount: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  session: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  verificationToken: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  pendingAccountLink: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  customerProfile: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  address: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  productCategory: {
    products: { target: "product", fk: "categoryId", localKey: "id", isMany: true },
  },
  product: {
    category: { target: "productCategory", fk: "id", localKey: "categoryId", isMany: false },
    inventory: { target: "inventory", fk: "productId", localKey: "id", isMany: false },
    images: { target: "productImage", fk: "productId", localKey: "id", isMany: true },
    imageVersions: { target: "productImageVersion", fk: "productId", localKey: "id", isMany: true },
    cartItems: { target: "cartItem", fk: "productId", localKey: "id", isMany: true },
    orderItems: { target: "orderItem", fk: "productId", localKey: "id", isMany: true },
  },
  productImage: {
    product: { target: "product", fk: "id", localKey: "productId", isMany: false },
  },
  productImageVersion: {
    product: { target: "product", fk: "id", localKey: "productId", isMany: false },
  },
  inventory: {
    product: { target: "product", fk: "id", localKey: "productId", isMany: false },
  },
  cart: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
    items: { target: "cartItem", fk: "cartId", localKey: "id", isMany: true },
  },
  cartItem: {
    cart: { target: "cart", fk: "id", localKey: "cartId", isMany: false },
    product: { target: "product", fk: "id", localKey: "productId", isMany: false },
  },
  order: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
    items: { target: "orderItem", fk: "orderId", localKey: "id", isMany: true },
    statusHistory: { target: "orderStatusHistory", fk: "orderId", localKey: "id", isMany: true },
    payment: { target: "payment", fk: "orderId", localKey: "id", isMany: false },
    refunds: { target: "refund", fk: "orderId", localKey: "id", isMany: true },
    voucherRedemption: { target: "voucherRedemption", fk: "orderId", localKey: "id", isMany: false },
    slaCompensation: { target: "slaCompensation", fk: "orderId", localKey: "id", isMany: false },
    feedback: { target: "feedback", fk: "orderId", localKey: "id", isMany: false },
    issueReports: { target: "issueReport", fk: "orderId", localKey: "id", isMany: true },
  },
  orderItem: {
    order: { target: "order", fk: "id", localKey: "orderId", isMany: false },
    product: { target: "product", fk: "id", localKey: "productId", isMany: false },
  },
  orderStatusHistory: {
    order: { target: "order", fk: "id", localKey: "orderId", isMany: false },
  },
  payment: {
    order: { target: "order", fk: "id", localKey: "orderId", isMany: false },
    transactions: { target: "paymentTransaction", fk: "paymentId", localKey: "id", isMany: true },
    refunds: { target: "refund", fk: "paymentId", localKey: "id", isMany: true },
  },
  paymentTransaction: {
    payment: { target: "payment", fk: "id", localKey: "paymentId", isMany: false },
  },
  refund: {
    order: { target: "order", fk: "id", localKey: "orderId", isMany: false },
    payment: { target: "payment", fk: "id", localKey: "paymentId", isMany: false },
  },
  voucher: {
    owner: { target: "user", fk: "id", localKey: "ownerUserId", isMany: false },
    redemptions: { target: "voucherRedemption", fk: "voucherId", localKey: "id", isMany: true },
    slaCompensation: { target: "slaCompensation", fk: "voucherId", localKey: "id", isMany: false },
  },
  voucherRedemption: {
    voucher: { target: "voucher", fk: "id", localKey: "voucherId", isMany: false },
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
    order: { target: "order", fk: "id", localKey: "orderId", isMany: false },
  },
  welcomeGiftGrant: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  slaCompensation: {
    order: { target: "order", fk: "id", localKey: "orderId", isMany: false },
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
    voucher: { target: "voucher", fk: "id", localKey: "voucherId", isMany: false },
  },
  rewardAccount: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
    transactions: { target: "rewardTransaction", fk: "rewardAccountId", localKey: "id", isMany: true },
  },
  rewardTransaction: {
    rewardAccount: { target: "rewardAccount", fk: "id", localKey: "rewardAccountId", isMany: false },
  },
  notification: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  notificationPreference: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  pushSubscription: {
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  feedback: {
    order: { target: "order", fk: "id", localKey: "orderId", isMany: false },
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
  },
  issueReport: {
    order: { target: "order", fk: "id", localKey: "orderId", isMany: false },
    user: { target: "user", fk: "id", localKey: "userId", isMany: false },
    history: { target: "issueReportHistory", fk: "issueReportId", localKey: "id", isMany: true },
  },
  issueReportHistory: {
    issueReport: { target: "issueReport", fk: "id", localKey: "issueReportId", isMany: false },
  },
  contactMessage: {},
  staffRole: {},
  auditLog: {
    actor: { target: "user", fk: "id", localKey: "actorUserId", isMany: false },
  },
  storeSettings: {},
  deliveryConfiguration: {},
  emailOutbox: {},
  rateLimitBucket: {},
};

const DATE_FIELDS = new Set([
  "emailVerifiedAt",
  "deletedAt",
  "lastLoginAt",
  "lastSeenAt",
  "lockedUntil",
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
  "occurredAt",
  "completedAt",
  "startsAt",
  "grantedAt",
  "readAt",
  "resolvedAt",
  "sentAt",
  "resetAt",
]);

const JSON_FIELDS: Record<string, number> = {
  beforeJson: 1950,
  afterJson: 1950,
  rawPayloadJson: 3900,
  deliverySlotsJson: 950,
};

const NO_CREATED_AT = new Set<ModelName>([
  "inventory",
  "notificationPreference",
  "storeSettings",
  "deliveryConfiguration",
  "rateLimitBucket",
  "welcomeGiftGrant",
  "orderItem",
]);

const NO_UPDATED_AT = new Set<ModelName>([
  "authAccount",
  "session",
  "verificationToken",
  "pendingAccountLink",
  "productImageVersion",
  "orderItem",
  "orderStatusHistory",
  "paymentTransaction",
  "voucherRedemption",
  "welcomeGiftGrant",
  "slaCompensation",
  "rewardTransaction",
  "notification",
  "pushSubscription",
  "issueReportHistory",
  "contactMessage",
  "staffRole",
  "auditLog",
  "emailOutbox",
  "rateLimitBucket",
]);

function getAppwrite() {
  const endpoint = process.env.APPWRITE_ENDPOINT || "https://sgp.cloud.appwrite.io/v1";
  const projectId = process.env.APPWRITE_PROJECT_ID || "";
  const apiKey = process.env.APPWRITE_API_KEY || "";
  const databaseId = process.env.APPWRITE_DATABASE_ID || "bepbanh";
  const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
  return { db: new Databases(client), databaseId };
}

function wrapAppwriteError(err: unknown): never {
  if (err && typeof err === "object") {
    const e = err as { code?: number; type?: string; message?: string };
    if (e.code === 409 || e.type === "document_already_exists") {
      throw new Prisma.PrismaClientKnownRequestError(e.message || "Unique constraint failed", {
        code: "P2002",
        clientVersion: "appwrite",
      });
    }
  }
  throw err;
}

function isJsonNullToken(v: unknown): boolean {
  if (v === Prisma.JsonNull || v === Prisma.DbNull) return true;
  if (v && typeof v === "object" && Object.prototype.toString.call(v) === "[object Object]") {
    const keys = Object.keys(v as Record<string, unknown>);
    if (keys.length === 0 && v.constructor && v.constructor.name !== "Object") return true;
  }
  return false;
}

function fromDoc(model: ModelName, doc: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { id: doc.$id };
  for (const [k, v] of Object.entries(doc)) {
    if (k.startsWith("$")) continue;
    if (DATE_FIELDS.has(k) && typeof v === "string" && v) {
      out[k] = new Date(v);
    } else if (k in JSON_FIELDS && typeof v === "string" && v) {
      try {
        out[k] = JSON.parse(v);
      } catch {
        out[k] = v;
      }
    } else {
      out[k] = v;
    }
  }
  // Safe defaults for patched attributes on legacy documents
  if (model === "user") {
    out.failedLoginAttempts = Number(out.failedLoginAttempts ?? 0);
    out.mustChangePassword = Boolean(out.mustChangePassword ?? false);
    out.totpEnabled = Boolean(out.totpEnabled ?? false);
  } else if (model === "rewardAccount") {
    out.balancePoints = Number(out.balancePoints ?? out.balance ?? 0);
  } else if (model === "customerProfile") {
    out.totalOrdersCache = Number(out.totalOrdersCache ?? out.totalOrders ?? 0);
    out.totalSpentVndCache = Number(out.totalSpentVndCache ?? out.totalSpentVnd ?? 0);
  } else if (model === "session") {
    out.rememberMe = Boolean(out.rememberMe ?? false);
    if (!out.lastSeenAt && out.createdAt) out.lastSeenAt = out.createdAt;
  } else if (model === "voucher") {
    out.isWelcomeGift = Boolean(out.isWelcomeGift ?? false);
    out.isSlaCompensation = Boolean(out.isSlaCompensation ?? false);
    out.maxUsesPerUser = Number(out.maxUsesPerUser ?? out.perUserLimit ?? 1);
    if (out.ownerUserId === undefined && out.assignedUserId !== undefined) {
      out.ownerUserId = out.assignedUserId;
    }
  }
  return out;
}

function toDocData(
  model: ModelName,
  data: Record<string, unknown>,
  isCreate = false
): { payload: Record<string, unknown>; nestedCreates: Array<{ rel: RelationSpec; items: Record<string, unknown>[] }> } {
  const out: Record<string, unknown> = {};
  const nestedCreates: Array<{ rel: RelationSpec; items: Record<string, unknown>[] }> = [];
  const nowIso = new Date().toISOString();
  const rels = RELATIONS[model] || {};

  for (const [k, v] of Object.entries(data)) {
    if (v === undefined || k === "id") continue;
    // Detect nested relation creates (e.g. items: { create: [...] }, payment: { create: {...} })
    if (k in rels && v && typeof v === "object" && !(v instanceof Date)) {
      const obj = v as Record<string, unknown>;
      if ("create" in obj && obj.create) {
        const items = Array.isArray(obj.create)
          ? (obj.create as Record<string, unknown>[])
          : [obj.create as Record<string, unknown>];
        nestedCreates.push({ rel: rels[k], items });
      }
      continue;
    }
    if (isJsonNullToken(v)) {
      out[k] = null;
    } else if (k in JSON_FIELDS) {
      if (v === null) {
        out[k] = null;
      } else {
        const str = typeof v === "string" ? v : JSON.stringify(v);
        out[k] = str.slice(0, JSON_FIELDS[k]);
      }
    } else if (v instanceof Date) {
      out[k] = v.toISOString();
    } else if (v && typeof v === "object" && ("increment" in (v as Record<string, unknown>) || "decrement" in (v as Record<string, unknown>))) {
      // handled in update()
      continue;
    } else {
      out[k] = v;
    }
  }

  if (isCreate && out.createdAt === undefined && !NO_CREATED_AT.has(model)) out.createdAt = nowIso;
  if (isCreate && model === "welcomeGiftGrant" && out.grantedAt === undefined) out.grantedAt = nowIso;
  if (isCreate && model === "session" && out.lastSeenAt === undefined) out.lastSeenAt = nowIso;
  if (isCreate && model === "voucher" && out.startsAt === undefined) out.startsAt = nowIso;
  if (out.updatedAt === undefined && !NO_UPDATED_AT.has(model)) out.updatedAt = nowIso;

  return { payload: out, nestedCreates };
}

async function listAll(model: ModelName): Promise<Record<string, unknown>[]> {
  const { db, databaseId } = getAppwrite();
  const colId = COLLECTION_MAP[model];
  const all: Record<string, unknown>[] = [];
  let cursor: string | undefined;

  while (true) {
    const queries = [Query.limit(200)];
    if (cursor) queries.push(Query.cursorAfter(cursor));
    const res = await db.listDocuments(databaseId, colId, queries);
    for (const d of res.documents) {
      all.push(fromDoc(model, d as unknown as Record<string, unknown>));
    }
    if (res.documents.length < 200) break;
    cursor = res.documents[res.documents.length - 1].$id;
  }
  return all;
}

async function matchWhereAsync(
  model: ModelName,
  row: Record<string, unknown>,
  where?: Record<string, unknown>,
  cache?: Map<ModelName, Record<string, unknown>[]>
): Promise<boolean> {
  if (!where) return true;
  const rels = RELATIONS[model] || {};

  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === "AND") {
      const list = Array.isArray(cond) ? cond : [cond];
      for (const c of list) {
        if (!(await matchWhereAsync(model, row, c as Record<string, unknown>, cache))) return false;
      }
      continue;
    }
    if (key === "OR" && Array.isArray(cond)) {
      let ok = false;
      for (const c of cond) {
        if (await matchWhereAsync(model, row, c as Record<string, unknown>, cache)) {
          ok = true;
          break;
        }
      }
      if (!ok) return false;
      continue;
    }
    if (key === "NOT") {
      const list = Array.isArray(cond) ? cond : [cond];
      for (const c of list) {
        if (await matchWhereAsync(model, row, c as Record<string, unknown>, cache)) return false;
      }
      continue;
    }

    // Nested relation filter (e.g. product: { deletedAt: null }, category: { slug: "banh-nuong" })
    if (key in rels && cond && typeof cond === "object" && !(cond instanceof Date)) {
      const rel = rels[key];
      const map = cache || new Map<ModelName, Record<string, unknown>[]>();
      if (!map.has(rel.target)) map.set(rel.target, await listAll(rel.target));
      const targets = map.get(rel.target)!;
      const related = targets.filter((t) => t[rel.fk] === row[rel.localKey]);
      const c = cond as Record<string, unknown>;
      if (rel.isMany) {
        if ("some" in c) {
          let any = false;
          for (const t of related) {
            if (await matchWhereAsync(rel.target, t, c.some as Record<string, unknown>, map)) {
              any = true;
              break;
            }
          }
          if (!any) return false;
        } else if ("none" in c) {
          for (const t of related) {
            if (await matchWhereAsync(rel.target, t, c.none as Record<string, unknown>, map)) return false;
          }
        }
      } else {
        const targetRow = related[0];
        if (!targetRow) return false;
        if (!(await matchWhereAsync(rel.target, targetRow, c, map))) return false;
      }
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
    if ("equals" in c) {
      const a = val instanceof Date ? val.getTime() : val;
      const b = c.equals instanceof Date ? c.equals.getTime() : c.equals;
      if (a !== b) return false;
    }
    if ("in" in c && Array.isArray(c.in)) {
      if (!c.in.includes(val)) return false;
    }
    if ("notIn" in c && Array.isArray(c.notIn)) {
      if (c.notIn.includes(val)) return false;
    }
    if ("not" in c) {
      if (c.not === null) {
        if (val === null || val === undefined) return false;
      } else if (typeof c.not === "object" && c.not && !(c.not instanceof Date)) {
        if (await matchWhereAsync(model, row, { [key]: c.not }, cache)) return false;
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
    if ("startsWith" in c && typeof c.startsWith === "string") {
      const hay = String(val ?? "");
      const needle = c.startsWith;
      if (c.mode === "insensitive") {
        if (!hay.toLowerCase().startsWith(needle.toLowerCase())) return false;
      } else if (!hay.startsWith(needle)) {
        return false;
      }
    }
    if ("gt" in c) {
      if (val === null || val === undefined) return false;
      const a = val instanceof Date ? val.getTime() : Number(val);
      const b = c.gt instanceof Date ? c.gt.getTime() : Number(c.gt);
      if (!(a > b)) return false;
    }
    if ("gte" in c) {
      if (val === null || val === undefined) return false;
      const a = val instanceof Date ? val.getTime() : Number(val);
      const b = c.gte instanceof Date ? c.gte.getTime() : Number(c.gte);
      if (!(a >= b)) return false;
    }
    if ("lt" in c) {
      if (val === null || val === undefined) return false;
      const a = val instanceof Date ? val.getTime() : Number(val);
      const b = c.lt instanceof Date ? c.lt.getTime() : Number(c.lt);
      if (!(a < b)) return false;
    }
    if ("lte" in c) {
      if (val === null || val === undefined) return false;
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
        if (av === null || av === undefined) return dir === "desc" ? 1 : -1;
        if (bv === null || bv === undefined) return dir === "desc" ? -1 : 1;
        const cmp = (av as number | string | boolean) > (bv as number | string | boolean) ? 1 : -1;
        return dir === "desc" ? -cmp : cmp;
      }
    }
    return 0;
  });
}

async function applyRelationsAndSelect(
  model: ModelName,
  rows: Record<string, unknown>[],
  include?: Record<string, unknown>,
  select?: Record<string, unknown>,
  cache?: Map<ModelName, Record<string, unknown>[]>
): Promise<Record<string, unknown>[]> {
  if (rows.length === 0) return rows;
  const rels = RELATIONS[model] || {};
  const map = cache || new Map<ModelName, Record<string, unknown>[]>();

  // Gather relations requested in either `include` or `select`
  const specObj = select || include;
  if (specObj) {
    for (const [key, cfg] of Object.entries(specObj)) {
      if (!cfg) continue;

      // Handle `_count: { select: { orders: true, redemptions: true } }`
      if (key === "_count" && typeof cfg === "object") {
        const countSel = ((cfg as Record<string, unknown>).select || cfg) as Record<string, unknown>;
        for (const row of rows) row._count = row._count || {};
        for (const [relKey, enabled] of Object.entries(countSel)) {
          if (!enabled || !(relKey in rels)) continue;
          const rel = rels[relKey];
          if (!map.has(rel.target)) map.set(rel.target, await listAll(rel.target));
          const allTargets = map.get(rel.target)!;
          for (const row of rows) {
            const cnt = allTargets.filter((t) => t[rel.fk] === row[rel.localKey]).length;
            (row._count as Record<string, number>)[relKey] = cnt;
          }
        }
        continue;
      }

      if (!(key in rels)) continue;
      const rel = rels[key];
      if (!map.has(rel.target)) map.set(rel.target, await listAll(rel.target));
      const allTargets = map.get(rel.target)!;
      const subCfg = typeof cfg === "object" ? (cfg as Record<string, unknown>) : {};

      for (const row of rows) {
        let matched = allTargets
          .filter((t) => t[rel.fk] === row[rel.localKey])
          .map((t) => ({ ...t }));

        if (subCfg.where) {
          const filtered: Record<string, unknown>[] = [];
          for (const m of matched) {
            if (await matchWhereAsync(rel.target, m, subCfg.where as Record<string, unknown>, map)) {
              filtered.push(m);
            }
          }
          matched = filtered;
        }
        if (subCfg.orderBy) matched = sortRows(matched, subCfg.orderBy);
        if (typeof subCfg.take === "number") matched = matched.slice(0, subCfg.take);
        if (subCfg.include || subCfg.select) {
          matched = await applyRelationsAndSelect(
            rel.target,
            matched,
            subCfg.include as Record<string, unknown> | undefined,
            subCfg.select as Record<string, unknown> | undefined,
            map
          );
        }
        row[key] = rel.isMany ? matched : matched[0] ?? null;
      }
    }
  }

  if (select) {
    return rows.map((row) => {
      const picked: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(select)) {
        if (v) picked[k] = row[k];
      }
      return picked;
    });
  }

  return rows;
}

function createModelDelegate(model: ModelName) {
  const colId = COLLECTION_MAP[model];

  const findMany = async (args: Record<string, unknown> = {}) => {
    const cache = new Map<ModelName, Record<string, unknown>[]>();
    const all = await listAll(model);
    let rows: Record<string, unknown>[] = [];
    if (args.where) {
      for (const r of all) {
        if (await matchWhereAsync(model, r, args.where as Record<string, unknown>, cache)) {
          rows.push(r);
        }
      }
    } else {
      rows = all;
    }
    if (args.orderBy) rows = sortRows(rows, args.orderBy);
    if (typeof args.skip === "number") rows = rows.slice(args.skip);
    if (typeof args.take === "number") rows = rows.slice(0, args.take);
    return applyRelationsAndSelect(
      model,
      rows,
      args.include as Record<string, unknown> | undefined,
      args.select as Record<string, unknown> | undefined,
      cache
    );
  };

  const findFirst = async (args: Record<string, unknown> = {}) => {
    const rows = await findMany({ ...args, take: 1 });
    return rows[0] ?? null;
  };

  const findUnique = async (args: Record<string, unknown> = {}) => {
    const where = (args.where || {}) as Record<string, unknown>;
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

  const create = async (args: {
    data: Record<string, unknown>;
    include?: Record<string, unknown>;
    select?: Record<string, unknown>;
  }) => {
    const { db, databaseId } = getAppwrite();
    const docId = (args.data.id as string) || ID.unique();
    const { payload, nestedCreates } = toDocData(model, args.data, true);
    let created: unknown;
    try {
      created = await db.createDocument(databaseId, colId, docId, payload);
    } catch (err) {
      wrapAppwriteError(err);
    }
    const row = fromDoc(model, created as Record<string, unknown>);

    // Perform any nested relation creates (e.g. order.items, order.payment, order.statusHistory, issueReport.history)
    for (const nc of nestedCreates) {
      const targetDelegate = createModelDelegate(nc.rel.target);
      for (const item of nc.items) {
        await targetDelegate.create({
          data: { ...item, [nc.rel.fk]: row[nc.rel.localKey] },
        });
      }
    }

    if (args.include || args.select) {
      const hydrated = await applyRelationsAndSelect(model, [row], args.include, args.select);
      return hydrated[0];
    }
    return row;
  };

  const update = async (args: {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
    include?: Record<string, unknown>;
    select?: Record<string, unknown>;
  }) => {
    const existing = await findUnique({ where: args.where });
    if (!existing) throw new Error(`Record not found in ${colId}`);
    const { db, databaseId } = getAppwrite();
    const { payload } = toDocData(model, args.data, false);
    for (const [k, v] of Object.entries(args.data)) {
      if (v && typeof v === "object" && !(v instanceof Date)) {
        const obj = v as Record<string, number>;
        if (typeof obj.increment === "number") payload[k] = Number(existing[k] || 0) + obj.increment;
        if (typeof obj.decrement === "number") payload[k] = Number(existing[k] || 0) - obj.decrement;
      }
    }
    let updated: unknown;
    try {
      updated = await db.updateDocument(databaseId, colId, String(existing.id), payload);
    } catch (err) {
      wrapAppwriteError(err);
    }
    const row = fromDoc(model, updated as Record<string, unknown>);
    if (args.include || args.select) {
      const hydrated = await applyRelationsAndSelect(model, [row], args.include, args.select);
      return hydrated[0];
    }
    return row;
  };

  const updateMany = async (args: { where?: Record<string, unknown>; data: Record<string, unknown> }) => {
    const rows = await findMany({ where: args.where });
    const { db, databaseId } = getAppwrite();
    for (const r of rows) {
      const { payload } = toDocData(model, args.data, false);
      for (const [k, v] of Object.entries(args.data)) {
        if (v && typeof v === "object" && !(v instanceof Date)) {
          const obj = v as Record<string, number>;
          if (typeof obj.increment === "number") payload[k] = Number(r[k] || 0) + obj.increment;
          if (typeof obj.decrement === "number") payload[k] = Number(r[k] || 0) - obj.decrement;
        }
      }
      await db.updateDocument(databaseId, colId, String(r.id), payload);
    }
    return { count: rows.length };
  };

  const upsert = async (args: {
    where: Record<string, unknown>;
    create: Record<string, unknown>;
    update: Record<string, unknown>;
    include?: Record<string, unknown>;
    select?: Record<string, unknown>;
  }) => {
    const existing = await findUnique({ where: args.where });
    if (existing) {
      return update({
        where: { id: existing.id },
        data: args.update,
        include: args.include,
        select: args.select,
      });
    }
    return create({ data: args.create, include: args.include, select: args.select });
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

  const aggregate = async (args: {
    where?: Record<string, unknown>;
    _sum?: Record<string, boolean>;
    _count?: boolean | Record<string, boolean>;
  } = {}) => {
    const rows = await findMany({ where: args.where });
    const res: Record<string, unknown> = {};
    if (args._sum) {
      const _sum: Record<string, number | null> = {};
      for (const field of Object.keys(args._sum)) {
        _sum[field] = rows.length === 0 ? null : rows.reduce((acc, r) => acc + Number(r[field] || 0), 0);
      }
      res._sum = _sum;
    }
    if (args._count) {
      if (args._count === true) {
        res._count = rows.length;
      } else {
        const _count: Record<string, number> = {};
        for (const field of Object.keys(args._count)) {
          _count[field] =
            field === "_all"
              ? rows.length
              : rows.filter((r) => r[field] !== null && r[field] !== undefined).length;
        }
        res._count = _count;
      }
    }
    return res;
  };

  const groupBy = async (args: {
    by: string[];
    where?: Record<string, unknown>;
    _sum?: Record<string, boolean>;
    _count?: boolean | Record<string, boolean>;
    orderBy?: Record<string, unknown>;
    take?: number;
  }) => {
    const rows = await findMany({ where: args.where });
    const groups = new Map<string, { keyObj: Record<string, unknown>; rows: Record<string, unknown>[] }>();
    for (const r of rows) {
      const keyObj: Record<string, unknown> = {};
      for (const f of args.by) keyObj[f] = r[f];
      const keyStr = JSON.stringify(keyObj);
      if (!groups.has(keyStr)) groups.set(keyStr, { keyObj, rows: [] });
      groups.get(keyStr)!.rows.push(r);
    }

    let result = [...groups.values()].map(({ keyObj, rows: gRows }) => {
      const item: Record<string, unknown> = { ...keyObj };
      if (args._sum) {
        const _sum: Record<string, number> = {};
        for (const f of Object.keys(args._sum)) {
          _sum[f] = gRows.reduce((acc, r) => acc + Number(r[f] || 0), 0);
        }
        item._sum = _sum;
      }
      if (args._count) {
        item._count = gRows.length;
      }
      return item;
    });

    if (args.orderBy) {
      const ob = args.orderBy as Record<string, unknown>;
      if (ob._sum && typeof ob._sum === "object") {
        const [[field, dir]] = Object.entries(ob._sum as Record<string, string>);
        result.sort((a, b) => {
          const av = Number(((a._sum as Record<string, number>) || {})[field] || 0);
          const bv = Number(((b._sum as Record<string, number>) || {})[field] || 0);
          return dir === "desc" ? bv - av : av - bv;
        });
      } else {
        result = sortRows(result, args.orderBy);
      }
    }

    if (typeof args.take === "number") result = result.slice(0, args.take);
    return result;
  };

  const findFirstOrThrow = async (args: Record<string, unknown> = {}) => {
    const row = await findFirst(args);
    if (!row) throw new Error(`Record not found in ${colId}`);
    return row;
  };

  const findUniqueOrThrow = async (args: Record<string, unknown> = {}) => {
    const row = await findUnique(args);
    if (!row) throw new Error(`Record not found in ${colId}`);
    return row;
  };

  return {
    findMany,
    findFirst,
    findFirstOrThrow,
    findUnique,
    findUniqueOrThrow,
    create,
    update,
    updateMany,
    upsert,
    delete: del,
    deleteMany,
    count,
    aggregate,
    groupBy,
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
