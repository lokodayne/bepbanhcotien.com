import { NextRequest } from "next/server";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { revokeCurrentSession } from "@/lib/security/session";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    await revokeCurrentSession();
    return jsonOk({ message: "Đã đăng xuất." });
  } catch (err) {
    return handleApiError(err);
  }
}
