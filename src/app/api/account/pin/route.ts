import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { hashPassword, verifyPassword } from "@/lib/security/password";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/csrf";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const SetPinSchema = z.object({
  orderPin: z.string().regex(/^\d{6}$/, "Mã PIN đặt hàng phải gồm đúng 6 chữ số."),
  currentPin: z.string().regex(/^\d{6}$/).optional(),
});

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const ip = getClientIp(req);
    const rl = await checkRateLimit(`set-pin:${session.userId}:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError(
        "Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.",
        429,
        "RATE_LIMITED"
      );
    }

    const parsed = SetPinSchema.parse(await req.json());
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, orderPinHash: true },
    });

    if (!user) {
      return jsonError("Không tìm thấy tài khoản.", 404, "USER_NOT_FOUND");
    }

    if (user.orderPinHash) {
      if (!parsed.currentPin || !verifyPassword(parsed.currentPin, user.orderPinHash)) {
        return jsonError("Mã PIN hiện tại không chính xác.", 401, "INVALID_CURRENT_PIN");
      }
    }

    const nextHash = hashPassword(parsed.orderPin);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        orderPinHash: nextHash,
        failedPinAttempts: 0,
        pinLockedUntil: null,
      },
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: user.orderPinHash ? "ORDER_PIN_UPDATED" : "ORDER_PIN_SET",
      targetType: "User",
      targetId: user.id,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });

    return jsonOk({
      hasOrderPin: true,
      message: user.orderPinHash
        ? "Đã cập nhật mã PIN đặt hàng 6 số."
        : "Đã thiết lập mã PIN đặt hàng 6 số thành công.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
