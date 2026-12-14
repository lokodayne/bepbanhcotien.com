import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { getCurrentSession } from "@/lib/security/session";

export const runtime = "nodejs";

const SubSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

const UnsubSchema = z.object({
  endpoint: z.string().url(),
});

export async function GET() {
  try {
    const publicKey = process.env.VAPID_PUBLIC_KEY || null;
    const session = await getCurrentSession();
    let subscribedCount = 0;

    if (session) {
      subscribedCount = await prisma.pushSubscription.count({
        where: { userId: session.userId },
      });
    }

    return jsonOk({
      configured: Boolean(publicKey && process.env.VAPID_PRIVATE_KEY),
      publicKey,
      subscribedCount,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const parsed = SubSchema.parse(await req.json());

    await prisma.pushSubscription.upsert({
      where: { endpoint: parsed.endpoint },
      create: {
        userId: session.userId,
        endpoint: parsed.endpoint,
        p256dh: parsed.keys.p256dh,
        auth: parsed.keys.auth,
      },
      update: {
        userId: session.userId,
        p256dh: parsed.keys.p256dh,
        auth: parsed.keys.auth,
      },
    });

    await prisma.notificationPreference.upsert({
      where: { userId: session.userId },
      create: { userId: session.userId, pushEnabled: true },
      update: { pushEnabled: true },
    });

    return jsonOk({ subscribed: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const parsed = UnsubSchema.parse(await req.json());

    await prisma.pushSubscription.deleteMany({
      where: {
        userId: session.userId,
        endpoint: parsed.endpoint,
      },
    });

    const remaining = await prisma.pushSubscription.count({
      where: { userId: session.userId },
    });

    if (remaining === 0) {
      await prisma.notificationPreference.upsert({
        where: { userId: session.userId },
        create: { userId: session.userId, pushEnabled: false },
        update: { pushEnabled: false },
      });
    }

    return jsonOk({ unsubscribed: true, remaining });
  } catch (err) {
    return handleApiError(err);
  }
}
