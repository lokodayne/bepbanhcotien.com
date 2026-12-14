import { UserRole } from "@prisma/client";
import { getCurrentSession } from "./session";

export class AuthError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 401, code = "UNAUTHORIZED") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function requireSession() {
  const session = await getCurrentSession();
  if (!session) {
    throw new AuthError("Vui lòng đăng nhập để tiếp tục.", 401, "UNAUTHORIZED");
  }
  return session;
}

export async function requireVerifiedCustomerOrStaff() {
  return requireSession();
}

export async function requireRole(allowedRoles: UserRole[], options?: { allowMustChangePassword?: boolean }) {
  const session = await requireSession();
  if (!allowedRoles.includes(session.user.role)) {
    throw new AuthError("Bạn không có quyền thực hiện thao tác này.", 403, "FORBIDDEN");
  }
  if (session.user.mustChangePassword && !options?.allowMustChangePassword) {
    throw new AuthError("Vui lòng đổi mật khẩu khởi tạo trước khi tiếp tục.", 403, "MUST_CHANGE_PASSWORD");
  }
  return session;
}

export const FOUNDER_ONLY: UserRole[] = [UserRole.FOUNDER];
export const FOUNDER_OR_ADMIN: UserRole[] = [UserRole.FOUNDER, UserRole.ADMIN];
export const BACKOFFICE_ROLES: UserRole[] = [UserRole.FOUNDER, UserRole.ADMIN, UserRole.STAFF];
