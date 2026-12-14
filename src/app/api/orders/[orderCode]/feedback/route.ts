import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { dispatchStaffNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const FeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(3, "Vui lòng nhập nhận xét tối thiểu 3 ký tự.").max(1000),
});

export async function POST(req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { orderCode } = await context.params;
    const parsed = FeedbackSchema.parse(await req.json());

    const order = await prisma.order.findUnique({ where: { orderCode } });
    if (!order || order.userId !== session.userId) {
      return jsonError("Bạn chỉ có thể đánh giá đơn hàng thuộc tài khoản của mình.", 403, "FORBIDDEN");
    }

    const feedback = await prisma.feedback.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        userId: session.userId,
        rating: parsed.rating,
        comment: parsed.comment,
      },
      update: {
        rating: parsed.rating,
        comment: parsed.comment,
      },
    });

    await dispatchStaffNotification({
      type: "STORE_ANNOUNCEMENT",
      title: `Đánh giá mới (${parsed.rating}★) cho đơn ${order.orderCode}`,
      body: parsed.comment.slice(0, 140),
      linkUrl: "/founder/issues",
      requireInteraction: false,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ORDER_FEEDBACK_SUBMITTED",
      targetType: "Feedback",
      targetId: feedback.id,
      afterJson: { orderCode, rating: parsed.rating },
    });

    return jsonOk({ feedback }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
