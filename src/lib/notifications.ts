import webpush from "web-push";
import { NotificationType, UserRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendSystemEmail } from "@/lib/email/mailer";

const URGENT_TYPES = new Set<NotificationType>([
  "ORDER_PLACED",
  "PAYMENT_AWAITING_VERIFICATION",
  "ORDER_CANCELLED",
  "ORDER_REJECTED",
  "REFUND_UPDATE",
]);

function isTypeEnabledByPref(
  type: NotificationType,
  pref: {
    ordersEnabled: boolean;
    paymentsEnabled: boolean;
    vouchersEnabled: boolean;
    rewardsEnabled: boolean;
    storeNewsEnabled: boolean;
  } | null
): boolean {
  if (!pref) return true;
  switch (type) {
    case "PAYMENT_AWAITING_VERIFICATION":
    case "PAYMENT_PAID":
    case "REFUND_UPDATE":
      return pref.paymentsEnabled;
    case "VOUCHER_GRANTED":
      return pref.vouchersEnabled;
    case "REWARD_UPDATED":
      return pref.rewardsEnabled;
    case "STORE_ANNOUNCEMENT":
      return pref.storeNewsEnabled;
    default:
      return pref.ordersEnabled;
  }
}

export interface DispatchNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string;
  sendEmail?: boolean;
  requireInteraction?: boolean;
  tag?: string;
  bypassPreferences?: boolean;
}

export async function dispatchNotification(params: DispatchNotificationParams) {
  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    include: {
      notificationPreference: true,
      pushSubscriptions: true,
    },
  });
  if (!user || user.deletedAt) return null;

  const pref = user.notificationPreference;
  if (!params.bypassPreferences && !isTypeEnabledByPref(params.type, pref)) {
    return null;
  }

  const notif = await prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      linkUrl: params.linkUrl || null,
    },
  });

  if (params.sendEmail && (!pref || pref.emailEnabled)) {
    const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
    await sendSystemEmail({
      toEmail: user.email,
      subject: `[Bếp Bánh Cô Tiên] ${params.title}`,
      title: params.title,
      bodyHtml: `<p>${params.body}</p>`,
      textBody: `${params.title}\n\n${params.body}`,
      ctaLabel: params.linkUrl ? "Xem chi tiết" : undefined,
      ctaUrl: params.linkUrl ? `${appUrl}${params.linkUrl}` : undefined,
    });
  }

  const vapidPub = process.env.VAPID_PUBLIC_KEY;
  const vapidPriv = process.env.VAPID_PRIVATE_KEY;
  const pushAllowed = params.bypassPreferences ? true : pref ? pref.pushEnabled : true;

  if (pushAllowed && vapidPub && vapidPriv && user.pushSubscriptions.length > 0) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:admin@bepbanhcotien.com",
      vapidPub,
      vapidPriv
    );

    const payload = JSON.stringify({
      id: notif.id,
      type: params.type,
      title: params.title,
      body: params.body,
      url: params.linkUrl || "/",
      tag: params.tag || `bbct-${params.type.toLowerCase()}-${notif.id}`,
      requireInteraction: params.requireInteraction ?? URGENT_TYPES.has(params.type),
      timestamp: Date.now(),
    });

    const staleEndpoints: string[] = [];

    for (const sub of user.pushSubscriptions) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
          { TTL: 86_400, urgency: URGENT_TYPES.has(params.type) ? "high" : "normal" }
        );
      } catch (err) {
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          staleEndpoints.push(sub.endpoint);
        }
      }
    }

    if (staleEndpoints.length > 0) {
      await prisma.pushSubscription.deleteMany({
        where: { endpoint: { in: staleEndpoints } },
      });
    }
  }

  return notif;
}

/**
 * Broadcast operational notifications (new orders, payment claims needing verification,
 * cancellations, issues, feedback, contact messages) to every active Founder, Admin, and Staff user.
 */
export async function dispatchStaffNotification(params: {
  type: NotificationType;
  title: string;
  body: string;
  linkUrl?: string;
  sendEmail?: boolean;
  requireInteraction?: boolean;
  tag?: string;
  roles?: UserRole[];
}) {
  const targetRoles: UserRole[] = params.roles ?? ["FOUNDER", "ADMIN", "STAFF"];
  const staffMembers = await prisma.user.findMany({
    where: {
      role: { in: targetRoles },
      status: "ACTIVE",
      deletedAt: null,
    },
    select: { id: true },
  });

  if (staffMembers.length === 0) return [];

  const results = await Promise.allSettled(
    staffMembers.map((staff) =>
      dispatchNotification({
        userId: staff.id,
        type: params.type,
        title: params.title,
        body: params.body,
        linkUrl: params.linkUrl,
        sendEmail: params.sendEmail,
        requireInteraction: params.requireInteraction ?? true,
        tag: params.tag,
        bypassPreferences: true,
      })
    )
  );

  return results
    .filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof dispatchNotification>>> => r.status === "fulfilled")
    .map((r) => r.value)
    .filter(Boolean);
}
