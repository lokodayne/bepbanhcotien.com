export interface DeliveryConfigShape {
  timezone: string;
  cutoffTime: string; // "HH:mm"
  nextDayStartTime: string; // "HH:mm"
  deliverySlots: string[];
}

function getTimePartsInZone(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(formatter.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour === "24" ? "0" : parts.hour),
    minute: Number(parts.minute),
  };
}

export function getEarliestDeliveryDateIso(
  now: Date,
  config: DeliveryConfigShape
): string {
  const tz = config.timezone || "Asia/Ho_Chi_Minh";
  const [cutH, cutM] = config.cutoffTime.split(":").map(Number);
  const parts = getTimePartsInZone(now, tz);

  const nowMinutes = parts.hour * 60 + parts.minute;
  const cutoffMinutes = (cutH || 15) * 60 + (cutM || 0);

  // Before cutoff (15:00): earliest is tomorrow (day + 1, from 14:00).
  // After or at cutoff: earliest is day after tomorrow (day + 2).
  const addDays = nowMinutes < cutoffMinutes ? 1 : 2;
  const baseUtc = Date.UTC(parts.year, parts.month - 1, parts.day + addDays);
  const d = new Date(baseUtc);
  return d.toISOString().slice(0, 10);
}

export function getSelectableDeliveryDates(
  now: Date,
  config: DeliveryConfigShape,
  count = 7
): string[] {
  const earliest = getEarliestDeliveryDateIso(now, config);
  const [y, m, d] = earliest.split("-").map(Number);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    out.push(dt.toISOString().slice(0, 10));
  }
  return out;
}

export function isValidDeliverySelection(params: {
  now: Date;
  requestedDateIso: string;
  requestedSlot: string;
  config: DeliveryConfigShape;
}): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(params.requestedDateIso)) return false;
  if (!params.config.deliverySlots.includes(params.requestedSlot)) return false;
  const earliest = getEarliestDeliveryDateIso(params.now, params.config);
  return params.requestedDateIso >= earliest;
}
