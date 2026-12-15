import { describe, expect, it } from "vitest";

import type { MgdClassSession, MgdPlan } from "../mgd/types";
import {
  bestValueId,
  cardBullets,
  compareRows,
  groupPlans,
  packSessions,
  perMonth,
  planLabel,
} from "../plans";
import {
  categoryStyle,
  isTestItem,
  occurrences,
  spots,
  spotsText,
  whenLabel,
} from "../schedule";

const FEATURES = [
  "Gym access", "Locker facility", "Group classes included", "Diet consultation",
  "Parking", "Steam & Sauna- Once in a Week", "BCA Test",
];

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

// Shaped like the live GymDesk response on 15 Dec 2026, in its own order.
const LIVE: MgdPlan[] = [
  plan({ name: "Free 12 Sauna/Steam Pack", price: 0, interval: "quarter", durationDays: 90 }),
  plan({ name: "Membership - One Day", price: 500, interval: "day_pass", durationDays: 1, features: FEATURES.slice(0, 5) }),
  plan({ name: "Membership - Weekly", price: 2000, interval: "custom", durationDays: 7, features: FEATURES.slice(0, 5) }),
  plan({ name: "Membership - Fortnight (15 Day)", price: 3000, interval: "custom", durationDays: 15, features: [...FEATURES, ""] }),
  plan({ name: "Membership - Haly-Yearly", price: 18000, interval: "half_year", durationDays: 180, features: FEATURES }),
  plan({ name: "Membership - Monthly", price: 4500, interval: "month", durationDays: 30, features: FEATURES }),
  plan({ name: "Membership-Yearly", price: 25000, interval: "year", durationDays: 365, features: FEATURES }),
  plan({ name: "Membership - Quarterly", price: 12000, interval: "quarter", durationDays: 90, features: ["Steam & Sauna Once in a Week;", ...FEATURES] }),
  plan({ name: "4 Sauna/Steam Bath Pack", price: 4000, interval: "month", durationDays: 30, features: ["4 sessions"] }),
  plan({ name: "1 Sauna/Steam Bath Pack", price: 1000, interval: "custom", durationDays: 7, features: ["1 sessions"] }),
];

describe("groupPlans", () => {
  const g = groupPlans(LIVE);

  it("leads with real memberships sorted by duration, typo hidden", () => {
    expect(g.memberships.map(planLabel)).toEqual(["Monthly", "Quarterly", "Half-yearly", "Yearly"]);
  });

  it("keeps short passes out of memberships (and out of PT)", () => {
    expect(g.passes.map(planLabel)).toEqual(["Day pass", "Weekly", "Fortnight"]);
  });

  it("puts sauna/steam in recovery and drops unpriced packs", () => {
    expect(g.recovery.map((p) => p.price)).toEqual([1000, 4000]);
    expect(g.recovery.map(packSessions)).toEqual([1, 4]);
    expect([...g.memberships, ...g.passes, ...g.recovery].some((p) => p.price === 0)).toBe(false);
  });

  it("never lists PT packages as memberships, and de-duplicates merged halves", () => {
    const pt = plan({ name: "PT – 12 sessions", price: 18000, interval: "custom", durationDays: 60 });
    const merged = groupPlans([...LIVE, pt, LIVE[5]]);
    expect(merged.memberships.map(planLabel)).toEqual(["Monthly", "Quarterly", "Half-yearly", "Yearly"]);
    expect([...merged.memberships, ...merged.passes, ...merged.recovery]).not.toContain(pt);
  });

  it("reads pack sessions only from an explicit count", () => {
    expect(packSessions(plan({ name: "Steam & sauna – 10 sessions", price: 9000, interval: "custom", features: ["Valid for 60 days"] }))).toBe(10);
    expect(packSessions(plan({ name: "Sauna 1 month", price: 900, interval: "month" }))).toBeNull();
    expect(packSessions(plan({ name: "12 Sauna/Steam Pack", price: 12000, interval: "quarter" }))).toBe(12);
  });

  it("computes per-month price and best value", () => {
    expect(g.memberships.map(perMonth)).toEqual([4500, 4000, 3000, 2083]);
    expect(bestValueId(g.memberships)).toBe("Membership-Yearly");
  });

  it("builds Everything-in bullets and a de-duplicated compare table", () => {
    const bullets = cardBullets(g.memberships);
    expect(bullets.get("Membership - Monthly")?.[0]).toBe("Gym, classes, lockers, parking");
    expect(bullets.get("Membership - Quarterly")).toEqual(["Everything in Monthly"]);
    const rows = compareRows([...g.passes, ...g.memberships]);
    expect(rows[0].text).toBe("Gym access, lockers, parking");
    const steam = rows.find((r) => r.key === "steam");
    expect(steam?.included["Membership - Weekly"]).toBeUndefined();
    expect(steam?.included["Membership - Monthly"]).toBe(true);
  });
});

function session(s: Partial<MgdClassSession>): MgdClassSession {
  return {
    id: "x", templateKey: "k", dayOfWeek: 2, startTime: "19:00", durationMin: 60,
    name: "HIIT", sport: "hiit", instructorName: "Rajveer", instructorAvatarUrl: null,
    intensity: 3, spotsTotal: 10, spotsBooked: 0, description: null, capacity: 10,
    priceMember: 500, priceNonMember: 500, currency: "INR", locationId: null, locationName: null,
    ...s,
  } as MgdClassSession;
}

describe("schedule", () => {
  // Tuesday 15 Dec 2026, 18:00 IST.
  const now = new Date("2026-12-15T18:00:00+05:30");

  it("starts from today, drops sessions already started, labels days", () => {
    const list = occurrences(
      [
        session({ dayOfWeek: 2, startTime: "08:00", name: "Power Yoga" }),
        session({ dayOfWeek: 2, startTime: "19:00" }),
        session({ dayOfWeek: 3, startTime: "08:00", name: "Bollywood Dance" }),
        session({ dayOfWeek: 4, startTime: "19:00", name: "Zumba" }),
      ],
      { now },
    );
    expect(list.map((o) => `${o.session.name} ${whenLabel(o)}`)).toEqual([
      "HIIT today 19:00",
      "Bollywood Dance tomorrow 08:00",
      "Zumba Thu 19:00",
    ]);
    // Today's 08:00 Power Yoga has passed; next Tuesday is outside 7 days.
    expect(list[0].date).toBe("2026-12-15");
  });

  it("reports spots left, low and full states", () => {
    expect(spotsText(session({ spotsBooked: 0 }))).toBe("10 of 10 spots free");
    expect(spots(session({ spotsBooked: 8 })).state).toBe("low");
    expect(spotsText(session({ spotsBooked: 12 }))).toBe("Full · waitlist");
  });

  it("hides ZZ test fixtures and colours unknown categories", () => {
    expect(isTestItem({ name: "ZZ TEST — Strength Basics" })).toBe(true);
    expect(isTestItem({ name: "Whey", brand: "ZZ Nutrition" })).toBe(true);
    expect(isTestItem({ name: "Zumba" })).toBe(false);
    expect(categoryStyle("strength").label).toBe("Strength");
  });
});
