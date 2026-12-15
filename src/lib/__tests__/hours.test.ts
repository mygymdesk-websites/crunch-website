import { describe, expect, it } from "vitest";

import {
  closesToday,
  hoursLine,
  locationHoursLine,
  openStatus,
  parseDays,
  parseSpan,
  parseWeekHours,
} from "../hours";

// 15 Dec 2026 is a Tuesday.
const ist = (iso: string) => new Date(`${iso}+05:30`);

const vasantKunj = {
  hours: [
    { label: "Monday – Saturday", value: "05:30 – 23:00" },
    { label: "Sunday", value: "10:00 – 17:00" },
  ],
  hours_summary: "Mon–Sun · 05:30 – 23:00",
};

describe("parseDays", () => {
  it("reads full, short, ranged and listed day labels", () => {
    expect(parseDays("Monday – Saturday")).toEqual([1, 2, 3, 4, 5, 6]);
    expect(parseDays("Mon-Fri")).toEqual([1, 2, 3, 4, 5]);
    expect(parseDays("Sat, Sun")).toEqual([0, 6]);
    expect(parseDays("Mon–Sun")).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(parseDays("Daily")).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(parseDays("Weekends")).toEqual([0, 6]);
  });

  it("refuses what it cannot read instead of guessing", () => {
    expect(parseDays("Public holidays")).toBeNull();
    expect(parseDays("")).toBeNull();
  });
});

describe("parseSpan", () => {
  it("reads 24h and am/pm spans and Closed", () => {
    expect(parseSpan("05:30 – 23:00")).toEqual({ open: 330, close: 1380 });
    expect(parseSpan("6 am - 10 pm")).toEqual({ open: 360, close: 1320 });
    expect(parseSpan("Closed")).toBeNull();
    expect(parseSpan("By appointment")).toBeUndefined();
  });
});

describe("hours line", () => {
  it("builds the one-liner from the per-day rows, not the summary", () => {
    // The summary says Mon–Sun; the table says Sunday closes at 17:00.
    expect(locationHoursLine(vasantKunj)).toBe(
      "Mon–Sat 05:30–23:00 · Sun 10:00–17:00",
    );
  });

  it("falls back to the summary line when there is no table", () => {
    const week = parseWeekHours({ hours: [], hours_summary: "Mon–Sun · 05:30 – 23:00" });
    expect(week && hoursLine(week)).toBe("Mon–Sun 05:30–23:00");
  });

  it("returns the admin's text untouched when nothing parses", () => {
    expect(
      locationHoursLine({ hours: [], hours_summary: "Call for timings" }),
    ).toBe("Call for timings");
  });
});

describe("openStatus (IST)", () => {
  const week = parseWeekHours(vasantKunj);

  it("is open mid-morning on a weekday, closing at 23:00", () => {
    expect(openStatus(week, ist("2026-12-15T10:00:00"))).toEqual({
      open: true,
      closesAt: "23:00",
    });
  });

  it("is closed before opening, opening today", () => {
    expect(openStatus(week, ist("2026-12-15T05:00:00"))).toEqual({
      open: false,
      opensAt: "05:30",
      opensDay: "today",
    });
  });

  it("uses Sunday's own hours", () => {
    // 20 Dec 2026 is a Sunday.
    expect(openStatus(week, ist("2026-12-20T18:00:00"))).toEqual({
      open: false,
      opensAt: "05:30",
      opensDay: "tomorrow",
    });
    expect(closesToday(week, ist("2026-12-20T12:00:00"))).toBe("17:00");
  });

  it("is independent of the server's timezone", () => {
    // 23:30 IST = 18:00 UTC: closed, whatever the host clock says.
    expect(openStatus(week, new Date("2026-12-15T18:00:00Z"))?.open).toBe(false);
  });

  it("says nothing when the hours are unknown", () => {
    expect(openStatus(null)).toBeNull();
  });
});
