import { NextRequest } from "next/server";
import { z } from "zod";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_OR_ADMIN, requireRole } from "@/lib/security/rbac";
import { adjustRewardPoints } from "@/lib/business/rewards";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const AdjustSchema = z.object({
  deltaPoints: z.number().int().refine((n) => n !== 0, "Số điểm thay đổi phải khác 0."),
  reason: z.string().trim().min(3, "Bắt buộc nhập lý do điều chỉnh điểm.").max(300),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_OR_ADMIN);
    const { id } = await context.params;
    const parsed = AdjustSchema.parse(await req.json());

    const result = await adjustRewardPoints({
      userId: id,
      deltaPoints: parsed.deltaPoints,
      reason: parsed.reason,
      createdByUserId: session.userId,
    });

    await dispatchNotification({
      userId: id,
      type: "REWARD_UPDATED",
      title: `Cập nhật điểm thưởng (${parsed.deltaPoints > 0 ? "+" : ""}${parsed.deltaPoints} điểm)`,
      body: `Lý do: ${parsed.reason}. Số dư hiện tại: ${result.account.balancePoints} điểm.`,
      linkUrl: "/rewards",
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "REWARD_POINTS_ADJUSTED",
      targetType: "RewardAccount",
      targetId: result.account.id,
      afterJson: { userId: id, deltaPoints: parsed.deltaPoints, reason: parsed.reason },
    });

    return jsonOk(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
