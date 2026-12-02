import { describe, expect, it } from "vitest";
import { parseCapture } from "./parse-capture";

// Wednesday, 2 Dec 2026
const NOW = new Date(2026, 11, 2, 14, 0);

describe("parseCapture", () => {
  it("plain text is a note", () => {
    expect(parseCapture("  an idea  ", NOW)).toEqual({ kind: "note", text: "an idea", tags: [], date: null });
  });

  it("[] makes a task, with tags and date", () => {
    expect(parseCapture("[] call dentist @tomorrow #Health #health", NOW)).toEqual({
      kind: "task",
      text: "call dentist",
      tags: ["health"],
      date: "2026-12-03",
    });
  });

  it("[ ] also works", () => {
    expect(parseCapture("[ ] ship it", NOW).kind).toBe("task");
  });

  it("weekday resolves to the next one, never today", () => {
    expect(parseCapture("x @wed", NOW).date).toBe("2026-12-09");
    expect(parseCapture("x @friday", NOW).date).toBe("2026-12-04");
  });

  it("ISO date and invalid dates", () => {
    expect(parseCapture("x @2027-01-15", NOW).date).toBe("2027-01-15");
    expect(parseCapture("x @2027-02-31", NOW).date).toBeNull();
  });

  it("leaves non-date @mentions and mid-word # alone", () => {
    const r = parseCapture("ping @alex about C#sharp", NOW);
    expect(r.text).toBe("ping @alex about C#sharp");
    expect(r.tags).toEqual([]);
  });
});
