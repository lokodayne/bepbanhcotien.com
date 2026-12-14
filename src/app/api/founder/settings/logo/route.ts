import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_ONLY, requireRole } from "@/lib/security/rbac";
import { saveValidatedUpload } from "@/lib/security/upload";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_ONLY);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return jsonError("Vui lòng chọn file logo chính thức.", 400, "MISSING_FILE");
    }

    const saved = await saveValidatedUpload({
      file,
      subDir: "brand",
      maxWidth: 800,
      createThumb: false,
    });

    await prisma.storeSettings.update({
      where: { id: "default" },
      data: { logoUrl: saved.url },
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "OFFICIAL_LOGO_UPDATED",
      targetType: "StoreSettings",
      targetId: "default",
      afterJson: { logoUrl: saved.url },
    });

    return jsonOk({ logoUrl: saved.url });
  } catch (err) {
    return handleApiError(err);
  }
}
