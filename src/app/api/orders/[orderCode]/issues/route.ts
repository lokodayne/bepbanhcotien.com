import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { saveValidatedUpload } from "@/lib/security/upload";
import { dispatchNotification, dispatchStaffNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const IssueSchema = z.object({
  category: z.enum([
    "WRONG_ITEM",
    "MISSING_ITEM",
    "DEFECTIVE_PRODUCT",
    "INCORRECT_ORDER",
    "PAYMENT_ISSUE",
    "DELIVERY_ISSUE",
    "OTHER",
  ]),
  description: z.string().trim().min(8, "Vui lòng mô tả chi tiết vấn đề (tối thiểu 8 ký tự).").max(2000),
});

export async function POST(req: NextRequest, context: { params: Promise<{ orderCode: string }> }) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const { orderCode } = await context.params;

    const order = await prisma.order.findUnique({ where: { orderCode } });
    if (!order || order.userId !== session.userId) {
      return jsonError("Bạn chỉ có thể báo cáo vấn đề cho đơn hàng thuộc tài khoản của mình.", 403, "FORBIDDEN");
    }

    const contentType = req.headers.get("content-type") || "";
    let category: string;
    let description: string;
    let attachmentUrl: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      category = String(form.get("category") || "");
      description = String(form.get("description") || "");
      const file = form.get("attachment");
      if (file instanceof File && file.size > 0) {
        const saved = await saveValidatedUpload({
          file,
          subDir: `issues/${order.orderCode}`,
          maxWidth: 1200,
          createThumb: false,
        });
        attachmentUrl = saved.url;
      }
    } else {
      const json = await req.json();
      category = json.category;
      description = json.description;
    }

    const parsed = IssueSchema.parse({ category, description });

    const issue = await prisma.issueReport.create({
      data: {
        orderId: order.id,
        userId: session.userId,
        category: parsed.category,
        description: parsed.description,
        attachmentUrl,
        status: "OPEN",
        history: {
          create: {
            status: "OPEN",
            note: "Khách hàng gửi báo cáo vấn đề.",
            actorUserId: session.userId,
          },
        },
      },
      include: { history: true },
    });

    await dispatchNotification({
      userId: session.userId,
      type: "STORE_ANNOUNCEMENT",
      title: `Đã tiếp nhận báo cáo sự cố đơn ${order.orderCode}`,
      body: "Bếp Bánh Cô Tiên đã nhận thông tin sự cố và sẽ kiểm tra xử lý sớm nhất. Hotline hỗ trợ: 0989 223122.",
      linkUrl: `/orders/${order.orderCode}`,
    });

    await dispatchStaffNotification({
      type: "STORE_ANNOUNCEMENT",
      title: `Báo cáo sự cố mới cho đơn ${order.orderCode}`,
      body: `Phân loại: ${parsed.category}. Nội dung: ${parsed.description.slice(0, 120)}`,
      linkUrl: "/founder/issues",
      requireInteraction: true,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ISSUE_REPORT_CREATED",
      targetType: "IssueReport",
      targetId: issue.id,
      afterJson: { orderCode, category: parsed.category },
    });

    return jsonOk({ issue }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
