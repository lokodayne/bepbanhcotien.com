import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { FOUNDER_ONLY, requireRole } from "@/lib/security/rbac";
import { hashPassword } from "@/lib/security/password";
import { writeAuditLog } from "@/lib/audit";

export const runtime = "nodejs";

const CreateStaffSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  role: z.enum(["ADMIN", "STAFF"]),
  initialPassword: z.string().min(10, "Mật khẩu tối thiểu 10 ký tự.").max(128),
});

export async function GET() {
  try {
    await requireRole(FOUNDER_ONLY);
    const staff = await prisma.user.findMany({
      where: { role: { in: ["FOUNDER", "ADMIN", "STAFF"] }, deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        mustChangePassword: true,
        createdAt: true,
      },
    });
    return jsonOk({ staff });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireRole(FOUNDER_ONLY);
    const parsed = CreateStaffSchema.parse(await req.json());

    const existing = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (existing) return jsonError("Email này đã tồn tại.", 409, "EMAIL_EXISTS");

    const user = await prisma.user.create({
      data: {
        email: parsed.email,
        name: parsed.name,
        role: parsed.role,
        status: "ACTIVE",
        passwordHash: hashPassword(parsed.initialPassword),
        emailVerifiedAt: new Date(),
        mustChangePassword: true,
        authAccounts: {
          create: { provider: "EMAIL", providerAccountId: parsed.email },
        },
        notificationPreference: { create: {} },
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "STAFF_CREATED",
      targetType: "User",
      targetId: user.id,
      afterJson: { email: user.email, role: user.role },
    });

    return jsonOk({ staff: user }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
