import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { getCurrentSession } from "@/lib/security/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/csrf";
import { dispatchStaffNotification } from "@/lib/notifications";

export const runtime = "nodejs";

const ContactSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập họ tên.").max(80),
  email: z.string().trim().email("Email không hợp lệ.").toLowerCase(),
  phone: z.string().trim().max(20).optional(),
  message: z.string().trim().min(10, "Nội dung tối thiểu 10 ký tự.").max(2000),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const ip = getClientIp(req);
    const rl = await checkRateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError("Bạn gửi quá nhiều yêu cầu. Vui lòng thử lại sau.", 429, "RATE_LIMITED");
    }

    const parsed = ContactSchema.parse(await req.json());
    const session = await getCurrentSession();

    const msg = await prisma.contactMessage.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        phone: parsed.phone || null,
        message: parsed.message,
        userId: session?.userId || null,
      },
    });

    await dispatchStaffNotification({
      type: "STORE_ANNOUNCEMENT",
      title: `Tin nhắn liên hệ mới từ ${parsed.name}`,
      body: `${parsed.phone ? `SĐT: ${parsed.phone} · ` : ""}${parsed.message.slice(0, 130)}`,
      linkUrl: "/founder",
      requireInteraction: true,
    });

    return jsonOk({ id: msg.id, message: "Cảm ơn bạn đã liên hệ Bếp Bánh Cô Tiên." }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
