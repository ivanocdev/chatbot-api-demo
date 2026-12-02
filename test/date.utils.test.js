import { describe, it, expect } from "vitest";
import { DateTime } from "luxon";
import {
  TIMEZONE,
  calculateNextDate,
  isReminderDue,
  calculateFirstReminderDate,
  nextReminderAfter,
} from "../src/utils/date.utils.js";

const day = (iso) => DateTime.fromISO(iso, { zone: TIMEZONE });

describe("reminder dates", () => {
  it("adds the right period for each frequency", () => {
    expect(calculateNextDate("2026-01-31", "semanal").toISODate()).toBe("2026-02-07");
    expect(calculateNextDate("2026-01-31", "quincenal").toISODate()).toBe("2026-02-14");
    expect(calculateNextDate("2026-01-31", "Mensual").toISODate()).toBe("2026-02-28");
    expect(() => calculateNextDate("2026-01-31", "anual")).toThrow(/Frecuencia/);
  });

  it("is due on the date and on any later day (missed runs still send)", () => {
    const today = day("2026-03-10T09:00");
    expect(isReminderDue("2026-03-10", today)).toBe(true);
    expect(isReminderDue("2026-03-08", today)).toBe(true);
    expect(isReminderDue("2026-03-11", today)).toBe(false);
  });

  it("moves a past start date to the next occurrence", () => {
    const now = day("2026-03-10T09:00");
    expect(calculateFirstReminderDate("2026-03-01", "semanal", now)).toBe("2026-03-15");
    expect(calculateFirstReminderDate("2026-03-20", "semanal", now)).toBe("2026-03-20");
  });

  it("skips missed periods when scheduling the next reminder", () => {
    const now = day("2026-03-10T09:00");
    expect(nextReminderAfter("2026-02-20", "semanal", now).toISODate()).toBe("2026-03-13");
  });
});
