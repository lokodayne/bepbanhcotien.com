import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";
import { saveValidatedUpload } from "@/lib/security/upload";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return jsonError("Vui lòng chọn ảnh đại diện.", 400, "MISSING_FILE");
    }

    const saved = await saveValidatedUpload({
      file,
      subDir: `avatars/${session.userId}`,
      maxWidth: 400,
      createThumb: false,
    });

    await prisma.user.update({
      where: { id: session.userId },
      data: { avatarUrl: saved.url },
    });

    return jsonOk({ avatarUrl: saved.url });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    await prisma.user.update({
      where: { id: session.userId },
      data: { avatarUrl: null },
    });
    return jsonOk({ avatarUrl: null });
  } catch (err) {
    return handleApiError(err);
  }
}
