import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonOk } from "@/lib/api-utils";
import { requireSession } from "@/lib/security/rbac";

export const runtime = "nodejs";

const AddressSchema = z.object({
  recipientName: z.string().trim().min(2, "Vui lòng nhập tên người nhận.").max(80),
  phone: z.string().trim().min(8, "Số điện thoại không hợp lệ.").max(20),
  province: z.string().trim().min(2, "Vui lòng chọn Tỉnh/Thành phố.").max(80),
  ward: z.string().trim().min(2, "Vui lòng chọn Phường/Xã.").max(100),
  streetAddress: z.string().trim().min(4, "Vui lòng nhập địa chỉ chi tiết.").max(200),
  note: z.string().trim().max(300).optional(),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  try {
    const session = await requireSession();
    const addresses = await prisma.address.findMany({
      where: { userId: session.userId, deletedAt: null },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
    return jsonOk({ addresses });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireSession();
    const parsed = AddressSchema.parse(await req.json());

    const count = await prisma.address.count({
      where: { userId: session.userId, deletedAt: null },
    });
    const shouldDefault = Boolean(parsed.isDefault) || count === 0;

    const address = await prisma.$transaction(async (tx) => {
      if (shouldDefault) {
        await tx.address.updateMany({
          where: { userId: session.userId, deletedAt: null },
          data: { isDefault: false },
        });
      }
      return tx.address.create({
        data: {
          userId: session.userId,
          recipientName: parsed.recipientName,
          phone: parsed.phone,
          province: parsed.province,
          ward: parsed.ward,
          streetAddress: parsed.streetAddress,
          note: parsed.note || null,
          isDefault: shouldDefault,
        },
      });
    });

    return jsonOk({ address }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
