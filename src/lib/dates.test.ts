import { describe, expect, it } from "vitest";
import { addDays, dateInTz, dueLabel, fmtHour, fmtMin, weekStart } from "./dates";

describe("dates", () => {
  it("finds the day in a time zone", () => {
    const d = new Date("2026-12-05T03:30:00Z");
    expect(dateInTz(d, "America/New_York")).toBe("2026-12-04");
    expect(dateInTz(d, "UTC")).toBe("2026-12-05");
    expect(dateInTz(d, "Not/AZone")).toBe("2026-12-04");
  });
  it("adds days across months", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("starts the week on Monday", () => {
    expect(weekStart("2026-12-04")).toBe("2026-11-30");
    expect(weekStart("2026-12-06")).toBe("2026-11-30");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
  });
  it("labels due dates", () => {
    expect(dueLabel("2026-12-04", "2026-12-04")).toBe("Today");
    expect(dueLabel("2026-12-01", "2026-12-04")).toBe("Overdue");
    expect(dueLabel("2026-12-05", "2026-12-04")).toBe("Tomorrow");
    expect(dueLabel("2026-12-08", "2026-12-04")).toBe("Tue");
    expect(dueLabel("2026-12-20", "2026-12-04")).toBe("Dec 20");
  });
  it("formats hours and minutes", () => {
    expect(fmtHour(13.5)).toBe("1:30");
    expect(fmtHour(0.25)).toBe("12:15");
    expect(fmtMin(90)).toBe("1h 30m");
    expect(fmtMin(120)).toBe("2h");
    expect(fmtMin(45)).toBe("45m");
  });
});
