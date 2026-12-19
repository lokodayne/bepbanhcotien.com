import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp } from "@/lib/security/csrf";

export const runtime = "nodejs";

const LookupSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ.").toLowerCase(),
});

/**
 * Che bớt họ tên: giữ nguyên chữ đầu của mỗi từ, các chữ sau thay bằng *.
 * "Cao Anh Duy" → "Cao A** D**"  (từ đầu giữ nguyên cho khách dễ nhận ra mình)
 */
function maskName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Khách hàng";
  return parts
    .map((word, idx) => {
      if (idx === 0) return word;
      if (word.length <= 1) return word;
      return `${word[0]}${"*".repeat(Math.min(3, word.length - 1))}`;
    })
    .join(" ");
}

/** 0989223122 → 0989***122 */
function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "***";
  return `${digits.slice(0, 4)}***${digits.slice(-3)}`;
}

/** duyisfinnn@gmail.com → du*******nn@gmail.com */
function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  if (local.length <= 4) return `${local[0]}***@${domain}`;
  return `${local.slice(0, 2)}${"*".repeat(Math.min(6, Math.max(3, local.length - 4)))}${local.slice(-2)}@${domain}`;
}

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const ip = getClientIp(req);

    // Siết chặt hơn bước gửi mail vì bước này có trả về thông tin tài khoản
    const rl = await checkRateLimit(`forgot-lookup:${ip}`, 6, 15 * 60 * 1000);
    if (!rl.allowed) {
      return jsonError(
        "Bạn đã tra cứu quá nhiều lần. Vui lòng thử lại sau 15 phút hoặc nhắn Zalo 0989223122.",
        429,
        "RATE_LIMITED"
      );
    }

    const { email } = LookupSchema.parse(await req.json());

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        name: true,
        email: true,
        phone: true,
        status: true,
        deletedAt: true,
        createdAt: true,
        emailVerifiedAt: true,
      },
    });

    if (!user || user.deletedAt || user.status !== "ACTIVE") {
      return jsonOk({
        found: false,
        message:
          "Không tìm thấy tài khoản đang hoạt động với email này. Kiểm tra lại email hoặc nhắn Zalo 0989223122 để được hỗ trợ.",
      });
    }

    return jsonOk({
      found: true,
      account: {
        maskedName: maskName(user.name),
        maskedEmail: maskEmail(user.email),
        maskedPhone: user.phone ? maskPhone(user.phone) : null,
        emailVerified: Boolean(user.emailVerifiedAt),
        joinedAt: user.createdAt,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
