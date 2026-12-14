import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { BACKOFFICE_ROLES, requireRole } from "@/lib/security/rbac";
import { dispatchNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const UpdateIssueSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]),
  resolutionNote: z.string().trim().max(1000).optional(),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireRole(BACKOFFICE_ROLES);
    const { id } = await context.params;
    const parsed = UpdateIssueSchema.parse(await req.json());

    const existing = await prisma.issueReport.findUnique({
      where: { id },
      include: { order: { select: { orderCode: true } } },
    });
    if (!existing) return jsonError("Không tìm thấy báo cáo vấn đề.", 404, "NOT_FOUND");

    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.issueReport.update({
        where: { id },
        data: {
          status: parsed.status,
          resolutionNote: parsed.resolutionNote ?? existing.resolutionNote,
        },
      });
      await tx.issueReportHistory.create({
        data: {
          issueReportId: id,
          status: parsed.status,
          note: parsed.resolutionNote || `Cập nhật trạng thái thành ${parsed.status}`,
          actorUserId: session.userId,
        },
      });
      return next;
    });

    await dispatchNotification({
      userId: existing.userId,
      type: "STORE_ANNOUNCEMENT",
      title: `Cập nhật xử lý sự cố đơn ${existing.order.orderCode}`,
      body: parsed.resolutionNote || `Trạng thái báo cáo sự cố đã chuyển sang ${parsed.status}.`,
      linkUrl: `/orders/${existing.order.orderCode}`,
      sendEmail: parsed.status === "RESOLVED" || parsed.status === "CLOSED",
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ISSUE_REPORT_UPDATED",
      targetType: "IssueReport",
      targetId: id,
      afterJson: parsed,
    });

    return jsonOk({ issue: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
