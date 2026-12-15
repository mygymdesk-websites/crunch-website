import { describe, expect, it } from "vitest";

import { pickPlan, quizExtra, quizPriceLine, targetDays } from "@/components/memberships/plan-copy";
import { isPtPackage, ptPackages, ptSessions } from "@/components/pt/pt-packages";
import { partsOfDay, slotsFor, trialDays } from "@/components/trial/slots";
import { parseWeekHours } from "@/lib/hours";
import type { MgdPlan } from "@/lib/mgd/types";
import { groupPlans, planLabel } from "@/lib/plans";

function plan(p: Partial<MgdPlan> & Pick<MgdPlan, "name" | "price" | "interval">): MgdPlan {
  return {
    id: p.name,
    currency: "INR",
    intervalLabel: "",
    durationDays: null,
    description: null,
    features: [],
    featured: false,
    displayOrder: 0,
    locationId: null,
    locationName: null,
    ...p,
  } as MgdPlan;
}

// Shaped like the live GymDesk rows on 15 Dec 2026.
const LIVE: MgdPlan[] = [
  plan({ name: "Membership - One Day", price: 500, interval: "day_pass", durationDays: 1 }),
  plan({ name: "Membership - Weekly", price: 2000, interval: "custom", durationDays: 7 }),
  plan({ name: "Membership - Fortnight (15 Day)", price: 3000, interval: "custom", durationDays: 15 }),
  plan({ name: "Membership - Monthly", price: 4500, interval: "month", durationDays: 30 }),
  plan({ name: "Membership - Quarterly", price: 12000, interval: "quarter", durationDays: 90, features: ["Steam & Sauna Once in a Week;"] }),
  plan({ name: "Membership - Haly-Yearly", price: 18000, interval: "half_year", durationDays: 180 }),
  plan({ name: "Membership-Yearly", price: 25000, interval: "year", durationDays: 365 }),
  plan({ name: "1 Sauna/Steam Bath Pack", price: 1000, interval: "custom", durationDays: 7, features: ["1 sessions"] }),
  plan({ name: "4 Sauna/Steam Bath Pack", price: 4000, interval: "month", durationDays: 30, features: ["4 sessions"] }),
];

describe("plan quiz", () => {
  const { memberships, passes, recovery } = groupPlans(LIVE);
  const match = (often: number, long: number) =>
    planLabel(pickPlan(targetDays({ often, long, love: 0 }), memberships, passes)!);

  it("follows the board's rules", () => {
    expect(match(0, 0)).toBe("Day pass");
    expect(match(1, 0)).toBe("Monthly");
    expect(match(2, 0)).toBe("Monthly");
    expect(match(0, 1)).toBe("Quarterly");
    expect(match(2, 2)).toBe("Yearly");
    expect(match(1, 2)).toBe("Half-yearly");
  });

  it("falls back to the nearest plan GymDesk sells", () => {
    const noHalf = memberships.filter((p) => planLabel(p) !== "Half-yearly");
    expect(planLabel(pickPlan(180, noHalf, passes)!)).toBe("Quarterly");
    expect(planLabel(pickPlan(1, memberships, passes.slice(1))!)).toBe("Weekly");
    expect(pickPlan(90, [], [])).toBeNull();
  });

  it("prices from the data", () => {
    const quarterly = memberships.find((p) => p.price === 12000)!;
    expect(quizPriceLine(quarterly)).toBe("₹12,000 · ₹4,000 a month");
    expect(quizPriceLine(passes[0])).toBe("₹500 a visit");
  });

  it("names this week's classes and the recovery packs", () => {
    const quarterly = memberships.find((p) => p.price === 12000)!;
    expect(quizExtra(0, quarterly, { classNames: ["HIIT", "Zumba"], recovery }).text).toContain(
      "HIIT and Zumba this week",
    );
    const steam = quizExtra(2, quarterly, { classNames: [], recovery });
    expect(steam.text).toContain("Quarterly includes weekly steam & sauna");
    expect(steam.text).toContain("₹1,000");
    expect(quizExtra(1, quarterly, { classNames: [], recovery }).link?.href).toBe("/personal-training");
  });
});

describe("PT packages", () => {
  it("never treats passes or sauna packs as PT", () => {
    expect(ptPackages(LIVE)).toEqual([]);
  });

  it("accepts genuinely named PT packages", () => {
    const pt = plan({ name: "PT Level 1 - 12 Sessions", price: 12000, interval: "custom", durationDays: 30 });
    expect(isPtPackage(pt)).toBe(true);
    expect(ptSessions(pt)).toBe(12);
    expect(isPtPackage(plan({ name: "Personal Training Trial", price: 0, interval: "custom" }))).toBe(false);
    expect(isPtPackage(plan({ name: "ZZ PT test", price: 5, interval: "custom" }))).toBe(false);
  });
});

describe("trial slots", () => {
  const week = parseWeekHours({
    hours: [
      { label: "Monday – Saturday", value: "05:30 – 23:00" },
      { label: "Sunday", value: "10:00 – 17:00" },
    ],
  });
  // Tue 15 Dec 2026, 09:10 IST.
  const now = Date.UTC(2026, 11, 15, 3, 40);

  it("lists the next seven days in IST", () => {
    const days = trialDays(now, week);
    expect(days.map((d) => d.long)).toEqual([
      "Tue 15 Dec", "Wed 16 Dec", "Thu 17 Dec", "Fri 18 Dec", "Sat 19 Dec", "Sun 20 Dec", "Mon 21 Dec",
    ]);
    expect(days[0].name).toBe("Today");
    expect(days[1].name).toBe("Tomorrow");
  });

  it("runs on the hour from opening + 1 h to closing − 1 h, Sunday on its own hours", () => {
    const days = trialDays(now, week);
    const wed = slotsFor(days[1], now).map((s) => s.label);
    expect(wed[0]).toBe("07:00");
    expect(wed.at(-1)).toBe("22:00");
    const sun = slotsFor(days[5], now).map((s) => s.label);
    expect(sun).toEqual(["11:00", "12:00", "13:00", "14:00", "15:00", "16:00"]);
  });

  it("disables times that have passed today (with an hour's notice)", () => {
    const today = slotsFor(trialDays(now, week)[0], now);
    expect(today.find((s) => s.label === "10:00")?.disabled).toBe(true);
    expect(today.find((s) => s.label === "11:00")?.disabled).toBe(false);
  });

  it("offers parts of the day the gym is open", () => {
    const sunday = partsOfDay(trialDays(now, week)[5], now);
    expect(sunday.map((p) => p.key)).toEqual(["morning", "afternoon"]);
    expect(sunday[0].range).toBe("10:00–12:00");
    const closed = { ...trialDays(now, week)[1], hours: null };
    expect(partsOfDay(closed, now)).toEqual([]);
  });
});
