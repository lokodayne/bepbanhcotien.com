import { prisma } from "@/lib/db";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { getEarliestDeliveryDateIso, getSelectableDeliveryDates } from "@/lib/business/delivery-window";

export const runtime = "nodejs";

export async function GET() {
  try {
    const [settings, delivery] = await Promise.all([
      prisma.storeSettings.findUnique({ where: { id: "default" } }),
      prisma.deliveryConfiguration.findUnique({ where: { id: "default" } }),
    ]);

    const slots = Array.isArray(delivery?.deliverySlotsJson)
      ? (delivery.deliverySlotsJson as string[])
      : ["14:00 - 16:00", "16:00 - 18:00", "18:00 - 20:00"];

    const shape = {
      timezone: delivery?.timezone || "Asia/Ho_Chi_Minh",
      cutoffTime: delivery?.cutoffTime || "15:00",
      nextDayStartTime: delivery?.nextDayStartTime || "14:00",
      deliverySlots: slots,
    };

    const now = new Date();
    const earliestDate = getEarliestDeliveryDateIso(now, shape);
    const selectableDates = getSelectableDeliveryDates(now, shape, 7);

    return jsonOk({
      store: {
        storeName: settings?.storeName || "Bếp Bánh Cô Tiên",
        slogan: settings?.slogan || "Homemade Flavors",
        phone: settings?.phone || "0989223122",
        email: settings?.email || "admin@bepbanhcotien.com",
        website: settings?.website || process.env.APP_URL || "",
        address: settings?.address || null,
        logoUrl: settings?.logoUrl || null,
        vatPercent: settings?.vatPercent ?? 0,
        cancellationFeeVnd: settings?.cancellationFeeVnd ?? 0,
      },
      delivery: {
        ...shape,
        baseShippingFeeVnd: delivery?.baseShippingFeeVnd ?? 25000,
        surchargeVnd: delivery?.surchargeVnd ?? 0,
        slaGraceMinutes: delivery?.slaGraceMinutes ?? 30,
        earliestDate,
        selectableDates,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
