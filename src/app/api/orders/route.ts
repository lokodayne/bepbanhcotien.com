import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { assertCsrf, handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { requireVerifiedCustomerOrStaff } from "@/lib/security/rbac";
import { generateOrderCode } from "@/lib/utils";
import { calculateOrderPricing } from "@/lib/business/pricing";
import { calculateAllInCoinDiscount } from "@/lib/business/tiencoins";
import { isValidDeliverySelection } from "@/lib/business/delivery-window";
import { generateVietQr, getVietQrBankConfig } from "@/lib/payments/vietqr";
import { dispatchNotification, dispatchStaffNotification } from "@/lib/notifications";
import { writeAuditLog } from "@/lib/audit";
import { getClientIp } from "@/lib/security/csrf";
import { verifyPassword } from "@/lib/security/password";
import { verifyBiometricOrderToken } from "@/lib/security/webauthn";

export const runtime = "nodejs";

const CreateOrderSchema = z.object({
  addressId: z.string().optional(),
  recipientName: z.string().trim().min(2).max(80).optional(),
  recipientPhone: z.string().trim().min(8).max(20).optional(),
  province: z.string().trim().min(2).max(80).optional(),
  ward: z.string().trim().min(2).max(100).optional(),
  streetAddress: z.string().trim().min(4).max(200).optional(),
  deliveryNote: z.string().trim().max(300).optional(),
  requestedDeliveryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  requestedDeliverySlot: z.string().min(3).max(40),
  voucherCode: z.string().trim().toUpperCase().optional(),
  useCoins: z.boolean().optional().default(false),
  orderPin: z
    .string()
    .regex(/^\d{6}$/, "Mã PIN đặt hàng phải gồm đúng 6 chữ số.")
    .optional(),
  biometricOrderToken: z.string().min(20).optional(),
  paymentMethod: z.literal("VIETQR", {
    errorMap: () => ({ message: "Hệ thống chỉ hỗ trợ thanh toán qua VietQR." }),
  }),
});

export async function GET(req: NextRequest) {
  try {
    const session = await requireVerifiedCustomerOrStaff();
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
    const limit = Math.min(30, Math.max(1, Number(req.nextUrl.searchParams.get("limit") || 10)));
    const status = req.nextUrl.searchParams.get("status");

    const where = {
      userId: session.userId,
      ...(status && status !== "ALL" ? { status: status as never } : {}),
    };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          items: true,
          payment: { select: { status: true, method: true, amountVnd: true, transferContent: true } },
        },
      }),
      prisma.order.count({ where }),
    ]);

    return jsonOk({ orders, total, page, limit });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertCsrf(req);
    const session = await requireVerifiedCustomerOrStaff();
    const parsed = CreateOrderSchema.parse(await req.json());

    // Server-side 6-digit Order PIN security check (lock 15 mins after 5 wrong attempts)
    const pinUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { id: true, orderPinHash: true, failedPinAttempts: true, pinLockedUntil: true },
    });
    if (!pinUser) {
      return jsonError("Không tìm thấy tài khoản.", 401, "UNAUTHORIZED");
    }
    const nowCheck = new Date();
    if (pinUser.pinLockedUntil && pinUser.pinLockedUntil > nowCheck) {
      const remainMin = Math.max(
        1,
        Math.ceil((pinUser.pinLockedUntil.getTime() - nowCheck.getTime()) / 60000)
      );
      return NextResponse.json(
        {
          error: `Bạn đã nhập sai mã PIN quá 5 lần. Chức năng đặt hàng tạm khóa ${remainMin} phút.`,
          code: "PIN_LOCKED",
          details: {
            lockedUntil: pinUser.pinLockedUntil.toISOString(),
            remainingMinutes: remainMin,
            attemptsUsed: 5,
            maxAttempts: 5,
          },
        },
        { status: 423 }
      );
    }
    if (parsed.biometricOrderToken) {
      const bioOk = verifyBiometricOrderToken(parsed.biometricOrderToken, session.userId);
      if (!bioOk) {
        return jsonError(
          "Phiên xác thực Face ID / Touch ID đã hết hạn. Vui lòng xác thực lại.",
          401,
          "INVALID_BIOMETRIC_TOKEN"
        );
      }
    }

    if (!pinUser.orderPinHash) {
      return jsonError(
        "Bạn chưa thiết lập mã PIN đặt hàng 6 số. Vui lòng tạo mã PIN trước khi đặt hàng.",
        400,
        "PIN_NOT_SET"
      );
    }
    if (!parsed.orderPin) {
      return jsonError("Vui lòng nhập mã PIN 6 số để xác nhận đặt hàng.", 400, "PIN_REQUIRED");
    }
    const pinOk = verifyPassword(parsed.orderPin, pinUser.orderPinHash);
    if (!pinOk) {
      const nextAttempts = (pinUser.failedPinAttempts || 0) + 1;
      if (nextAttempts >= 5) {
        const lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
        await prisma.user.update({
          where: { id: pinUser.id },
          data: { failedPinAttempts: 0, pinLockedUntil: lockedUntil },
        });
        return NextResponse.json(
          {
            error: "Bạn đã nhập sai mã PIN 5 lần liên tiếp. Chức năng đặt hàng tạm khóa 15 phút.",
            code: "PIN_LOCKED",
            details: {
              lockedUntil: lockedUntil.toISOString(),
              remainingMinutes: 15,
              attemptsUsed: 5,
              maxAttempts: 5,
            },
          },
          { status: 423 }
        );
      }
      await prisma.user.update({
        where: { id: pinUser.id },
        data: { failedPinAttempts: nextAttempts },
      });
      return NextResponse.json(
        {
          error: `Mã PIN không chính xác (${nextAttempts}/5). Sai quá 5 lần sẽ tạm khóa đặt hàng 15 phút.`,
          code: "INVALID_PIN",
          details: { attemptsUsed: nextAttempts, maxAttempts: 5 },
        },
        { status: 401 }
      );
    }
    if (pinUser.failedPinAttempts > 0 || pinUser.pinLockedUntil) {
      await prisma.user.update({
        where: { id: pinUser.id },
        data: { failedPinAttempts: 0, pinLockedUntil: null },
      });
    }

    // Resolve shipping snapshot
    let recipientName = parsed.recipientName || "";
    let recipientPhone = parsed.recipientPhone || "";
    let province = parsed.province || "";
    let ward = parsed.ward || "";
    let streetAddress = parsed.streetAddress || "";
    let deliveryNote = parsed.deliveryNote || null;

    if (parsed.addressId) {
      const addr = await prisma.address.findFirst({
        where: { id: parsed.addressId, userId: session.userId, deletedAt: null },
      });
      if (!addr) {
        return jsonError("Địa chỉ giao hàng không hợp lệ.", 400, "INVALID_ADDRESS");
      }
      recipientName = addr.recipientName;
      recipientPhone = addr.phone;
      province = addr.province;
      ward = addr.ward;
      streetAddress = addr.streetAddress;
      if (!deliveryNote && addr.note) deliveryNote = addr.note;
    }

    if (!recipientName || !recipientPhone || !province || !ward || !streetAddress) {
      return jsonError("Vui lòng nhập đầy đủ thông tin địa chỉ nhận hàng.", 400, "MISSING_ADDRESS");
    }

    const [settings, deliveryConfig, cart] = await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: "default" } }),
      prisma.deliveryConfiguration.findUnique({ where: { id: "default" } }),
      prisma.cart.findUnique({
        where: { userId: session.userId },
        include: {
          items: {
            include: {
              product: {
                include: {
                  inventory: true,
                  images: { where: { status: "APPROVED" }, orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1 },
                },
              },
            },
          },
        },
      }),
    ]);

    if (!cart || cart.items.length === 0) {
      return jsonError("Giỏ hàng đang trống.", 400, "EMPTY_CART");
    }

    const slots = Array.isArray(deliveryConfig?.deliverySlotsJson)
      ? (deliveryConfig.deliverySlotsJson as string[])
      : ["14:00 - 16:00", "16:00 - 18:00", "18:00 - 20:00"];

    const windowValid = isValidDeliverySelection({
      now: new Date(),
      requestedDateIso: parsed.requestedDeliveryDate,
      requestedSlot: parsed.requestedDeliverySlot,
      config: {
        timezone: deliveryConfig?.timezone || "Asia/Ho_Chi_Minh",
        cutoffTime: deliveryConfig?.cutoffTime || "15:00",
        nextDayStartTime: deliveryConfig?.nextDayStartTime || "14:00",
        deliverySlots: slots,
      },
    });
    if (!windowValid) {
      return jsonError(
        "Ngày hoặc khung giờ giao hàng không hợp lệ theo quy định đặt bánh (trước 15:00 giao từ 14:00 hôm sau).",
        400,
        "INVALID_DELIVERY_WINDOW"
      );
    }

    // Validate active products & stock
    for (const ci of cart.items) {
      if (!ci.product.isVisible || ci.product.deletedAt) {
        return jsonError(`Sản phẩm "${ci.product.name}" hiện ngừng bán.`, 409, "PRODUCT_UNAVAILABLE");
      }
      if (ci.product.inventory?.trackInventory && ci.quantity > ci.product.inventory.stock) {
        return jsonError(
          `Sản phẩm "${ci.product.name}" chỉ còn ${ci.product.inventory.stock} phần.`,
          409,
          "INSUFFICIENT_STOCK"
        );
      }
    }

    // Validate voucher server-side
    let voucherRecord = null;
    if (parsed.voucherCode) {
      voucherRecord = await prisma.voucher.findFirst({
        where: { code: parsed.voucherCode, deletedAt: null },
        include: { _count: { select: { redemptions: true } } },
      });
      const now = new Date();
      if (
        !voucherRecord ||
        !voucherRecord.isActive ||
        voucherRecord.startsAt > now ||
        voucherRecord.expiresAt <= now
      ) {
        return jsonError("Voucher không hợp lệ hoặc đã hết hạn.", 400, "INVALID_VOUCHER");
      }
      if (voucherRecord.ownerUserId && voucherRecord.ownerUserId !== session.userId) {
        return jsonError("Voucher không thuộc tài khoản của bạn.", 403, "FORBIDDEN_VOUCHER");
      }
      if (
        voucherRecord.maxTotalUses !== null &&
        voucherRecord._count.redemptions >= voucherRecord.maxTotalUses
      ) {
        return jsonError("Voucher đã hết lượt sử dụng.", 400, "VOUCHER_EXHAUSTED");
      }
      const userUsed = await prisma.voucherRedemption.count({
        where: { voucherId: voucherRecord.id, userId: session.userId },
      });
      if (userUsed >= voucherRecord.maxUsesPerUser) {
        return jsonError("Bạn đã sử dụng hết lượt của voucher này.", 400, "VOUCHER_USED");
      }
    }

    const pricing = calculateOrderPricing({
      items: cart.items.map((ci) => ({ unitPriceVnd: ci.product.priceVnd, quantity: ci.quantity })),
      baseShippingFeeVnd: deliveryConfig?.baseShippingFeeVnd ?? 25000,
      surchargeVnd: deliveryConfig?.surchargeVnd ?? 0,
      vatPercent: settings?.vatPercent ?? 0,
      voucher: voucherRecord,
    });

    if (voucherRecord && pricing.subtotalVnd < voucherRecord.minOrderVnd) {
      return jsonError("Đơn hàng chưa đạt giá trị tối thiểu cho voucher.", 400, "VOUCHER_MIN_ORDER");
    }

    // Active Shopping Events + All-in TiênCoins (1 coin = 1đ)
    const [activeEvents, rewardAccount] = await Promise.all([
      prisma.shoppingEvent.findMany({
        where: { isActive: true, minOrderVnd: { lte: pricing.subtotalVnd } },
        orderBy: { sortOrder: "asc" },
      }),
      parsed.useCoins
        ? prisma.rewardAccount.findUnique({ where: { userId: session.userId } })
        : Promise.resolve(null),
    ]);

    const bestEventDiscountPct = activeEvents.reduce(
      (max, ev) => (ev.discountPercent > max ? ev.discountPercent : max),
      0
    );
    const eventDiscountVnd =
      bestEventDiscountPct > 0
        ? Math.min(pricing.subtotalVnd, Math.floor((pricing.subtotalVnd * bestEventDiscountPct) / 100))
        : 0;
    const totalAfterEvent = Math.max(0, pricing.totalVnd - eventDiscountVnd);

    const coinsToUse =
      parsed.useCoins && rewardAccount
        ? calculateAllInCoinDiscount(rewardAccount.balancePoints, totalAfterEvent)
        : 0;
    const finalTotalVnd = Math.max(0, totalAfterEvent - coinsToUse);

    const orderCode = generateOrderCode();
    const transferContent = orderCode.replace(/[^A-Z0-9]/g, "");
    const bankCfg = getVietQrBankConfig();
    const qrResult = await generateVietQr({
      bankBin: bankCfg.bankBin,
      accountNumber: bankCfg.bankAccountNumber,
      accountName: bankCfg.bankAccountName,
      amountVnd: finalTotalVnd,
      transferContent,
      renderImage: false,
    });
    const qrPayload = qrResult.qrPayload;

    const createdOrder = await prisma.$transaction(async (tx) => {
      // Atomic TiênCoins deduction if enabled
      if (coinsToUse > 0 && rewardAccount) {
        const dec = await tx.rewardAccount.updateMany({
          where: { id: rewardAccount.id, balancePoints: { gte: coinsToUse } },
          data: { balancePoints: { decrement: coinsToUse } },
        });
        if (dec.count === 0) {
          throw new Error("INSUFFICIENT_COINS");
        }
        await tx.rewardTransaction.create({
          data: {
            rewardAccountId: rewardAccount.id,
            deltaPoints: -coinsToUse,
            reason: `Dùng ${coinsToUse.toLocaleString("vi-VN")} TiênCoins giảm giá đơn ${orderCode}`,
            createdByUserId: session.userId,
          },
        });
      }

      // Atomic stock decrement
      for (const ci of cart.items) {
        if (ci.product.inventory?.trackInventory) {
          const updatedInv = await tx.inventory.updateMany({
            where: { productId: ci.productId, stock: { gte: ci.quantity } },
            data: { stock: { decrement: ci.quantity } },
          });
          if (updatedInv.count === 0) {
            throw new Error(`INSUFFICIENT_STOCK:${ci.product.name}`);
          }
        }
      }

      const order = await tx.order.create({
        data: {
          orderCode,
          userId: session.userId,
          status: "PENDING_CONFIRMATION",
          paymentStatus: "UNPAID",
          recipientName,
          recipientPhone,
          province,
          ward,
          streetAddress,
          deliveryNote,
          requestedDeliveryDate: new Date(`${parsed.requestedDeliveryDate}T00:00:00+07:00`),
          requestedDeliverySlot: parsed.requestedDeliverySlot,
          subtotalVnd: pricing.subtotalVnd,
          voucherDiscountVnd: pricing.voucherDiscountVnd + eventDiscountVnd,
          coinsUsed: coinsToUse,
          coinDiscountVnd: coinsToUse,
          shippingFeeVnd: pricing.shippingFeeVnd,
          surchargeVnd: pricing.surchargeVnd,
          vatVnd: pricing.vatVnd,
          totalVnd: finalTotalVnd,
          voucherCodeSnapshot: voucherRecord?.code || null,
          items: {
            create: cart.items.map((ci) => ({
              productId: ci.productId,
              productNameSnapshot: ci.product.name,
              productSlugSnapshot: ci.product.slug,
              unitPriceVndSnapshot: ci.product.priceVnd,
              quantity: ci.quantity,
              lineTotalVnd: ci.product.priceVnd * ci.quantity,
              imageUrlSnapshot: ci.product.images[0]?.thumbUrl || ci.product.images[0]?.url || null,
            })),
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: "PENDING_CONFIRMATION",
              changedByUserId: session.userId,
              note: "Khách hàng đặt đơn mới (VietQR).",
            },
          },
          payment: {
            create: {
              method: "VIETQR",
              status: "UNPAID",
              amountVnd: finalTotalVnd,
              bankBin: bankCfg.bankBin,
              bankAccountNumber: bankCfg.bankAccountNumber,
              bankAccountName: bankCfg.bankAccountName,
              transferContent,
              qrPayload,
            },
          },
        },
        include: { items: true, payment: true },
      });

      if (voucherRecord) {
        await tx.voucherRedemption.create({
          data: {
            voucherId: voucherRecord.id,
            userId: session.userId,
            orderId: order.id,
            discountVnd: pricing.voucherDiscountVnd,
          },
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    });

    await dispatchNotification({
      userId: session.userId,
      type: "ORDER_PLACED",
      title: `Đặt hàng thành công ${createdOrder.orderCode}`,
      body: `Đơn hàng trị giá ${createdOrder.totalVnd.toLocaleString("vi-VN")}đ đang chờ thanh toán VietQR và xác nhận từ Bếp.`,
      linkUrl: `/orders/${createdOrder.orderCode}`,
      sendEmail: true,
    });

    await dispatchStaffNotification({
      type: "ORDER_PLACED",
      title: `Đơn hàng mới ${createdOrder.orderCode} cần xác nhận`,
      body: `Khách ${createdOrder.recipientName} đặt đơn ${createdOrder.totalVnd.toLocaleString("vi-VN")}đ (VietQR). Mở ngay để xác nhận và kiểm tra thanh toán.`,
      linkUrl: `/founder/orders/${createdOrder.orderCode}`,
      tag: `staff-order-${createdOrder.orderCode}`,
      requireInteraction: true,
    });

    await writeAuditLog({
      actorUserId: session.userId,
      action: "ORDER_CREATED",
      targetType: "Order",
      targetId: createdOrder.id,
      afterJson: { orderCode: createdOrder.orderCode, totalVnd: createdOrder.totalVnd },
      ipAddress: getClientIp(req),
    });

    return jsonOk({ order: createdOrder }, 201);
  } catch (err) {
    if (err instanceof Error && err.message === "INSUFFICIENT_COINS") {
      return jsonError("Số dư TiênCoins đã thay đổi. Vui lòng thử lại.", 409, "INSUFFICIENT_COINS");
    }
    if (err instanceof Error && err.message.startsWith("INSUFFICIENT_STOCK:")) {
      return jsonError(`Sản phẩm "${err.message.split(":")[1]}" vừa hết hàng.`, 409, "INSUFFICIENT_STOCK");
    }
    return handleApiError(err);
  }
}
