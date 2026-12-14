import { describe, expect, it } from "vitest";
import {
  getEarliestDeliveryDateIso,
  isValidDeliverySelection,
} from "@/lib/business/delivery-window";

const config = {
  timezone: "Asia/Ho_Chi_Minh",
  cutoffTime: "15:00",
  nextDayStartTime: "14:00",
  deliverySlots: ["14:00 - 16:00", "16:00 - 18:00", "18:00 - 20:00"],
};

describe("delivery-window Asia/Ho_Chi_Minh 15:00 cutoff", () => {
  it("allows next-day delivery when ordered before 15:00 ICT", () => {
    // 2026-12-13 14:30 ICT = 2026-12-13T07:30:00Z
    const beforeCutoff = new Date("2026-12-13T07:30:00Z");
    expect(getEarliestDeliveryDateIso(beforeCutoff, config)).toBe("2026-12-14");
    expect(
      isValidDeliverySelection({
        now: beforeCutoff,
        requestedDateIso: "2026-12-14",
        requestedSlot: "14:00 - 16:00",
        config,
      })
    ).toBe(true);
  });

  it("pushes earliest delivery to day+2 when ordered at or after 15:00 ICT", () => {
    // 2026-12-13 15:05 ICT = 2026-12-13T08:05:00Z
    const afterCutoff = new Date("2026-12-13T08:05:00Z");
    expect(getEarliestDeliveryDateIso(afterCutoff, config)).toBe("2026-12-15");
    expect(
      isValidDeliverySelection({
        now: afterCutoff,
        requestedDateIso: "2026-12-14",
        requestedSlot: "14:00 - 16:00",
        config,
      })
    ).toBe(false);
  });

  it("rejects unknown delivery slots", () => {
    const now = new Date("2026-12-13T07:00:00Z");
    expect(
      isValidDeliverySelection({
        now,
        requestedDateIso: "2026-12-14",
        requestedSlot: "09:00 - 11:00",
        config,
      })
    ).toBe(false);
  });
});
