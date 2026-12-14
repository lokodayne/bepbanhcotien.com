import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "@/lib/security/rbac";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, ...data }, { status });
}

export function jsonError(message: string, status = 400, code = "BAD_REQUEST") {
  return NextResponse.json({ ok: false, error: message, code }, { status });
}

export function assertCsrf(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    throw new AuthError("Yêu cầu không hợp lệ (CSRF origin mismatch).", 403, "CSRF_FAILED");
  }
}

export function handleApiError(err: unknown) {
  if (err instanceof AuthError) {
    return jsonError(err.message, err.status, err.code);
  }
  if (err instanceof ZodError) {
    const first = err.errors[0]?.message || "Dữ liệu đầu vào không hợp lệ.";
    return jsonError(first, 400, "VALIDATION_ERROR");
  }
  console.error("[api] Unhandled error:", err);
  return jsonError("Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.", 500, "INTERNAL_ERROR");
}
