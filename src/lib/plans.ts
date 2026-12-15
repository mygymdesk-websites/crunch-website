import type { MgdPlan } from "./mgd/types";
import { isTestItem } from "./schedule";

/**
 * Membership plans, as the Memberships board groups them.
 *
 * The live /packages page mixed everything in one list in random order: four
 * unpriced "FREE" sauna packs led the page (showing "Contact us" as the big
 * price), and the Weekly/Fortnight passes sat under the "Personal training
 * packages" heading. The client's rules (Memberships board, notes 1–4):
 *
 *   memberships  — duration ≥ 30 days, sorted by duration;
 *   short passes — duration < 30 days;
 *   sauna/steam  — packs, shown as a compact table with VALIDITY, not "per month";
 *   hidden       — anything without a price.
 *
 * Grouping is by what a plan IS, never by where it sits in the API response.
 */

export type PlanGroup = "membership" | "pass" | "recovery" | "hidden";

const INTERVAL_DAYS: Record<string, number> = {
  day_pass: 1,
  week: 7,
  month: 30,
  quarter: 90,
  half_year: 180,
  year: 365,
};

export function planDays(plan: MgdPlan): number {
  return plan.durationDays ?? INTERVAL_DAYS[plan.interval] ?? 0;
}

export function isRecoveryPack(plan: MgdPlan): boolean {
  return /sauna|steam/i.test(plan.name);
}

/** Named as personal training ("PT …", "Personal training …"). PT has its own page. */
export function isPtPlan(plan: MgdPlan): boolean {
  return /\bpt\b|personal training/i.test(plan.name);
}

export function planGroup(plan: MgdPlan): PlanGroup {
  if (!(plan.price > 0) || isTestItem(plan)) return "hidden";
  if (isRecoveryPack(plan)) return "recovery";
  // PT packages are sold on /personal-training, never as a membership card.
  if (isPtPlan(plan)) return "hidden";
  return planDays(plan) >= 30 ? "membership" : "pass";
}

const MEMBERSHIP_LABELS: Record<number, string> = {
  30: "Monthly",
  90: "Quarterly",
  180: "Half-yearly",
  365: "Yearly",
};

/**
 * Display name. Membership names are derived from the duration ("Membership -
 * Haly-Yearly" reads "Half-yearly" on the site even before Crunch fixes the
 * typo in GymDesk); anything else keeps its GymDesk name minus the
 * "Membership -" prefix.
 */
export function planLabel(plan: MgdPlan): string {
  const days = planDays(plan);
  const group = planGroup(plan);
  if (group === "membership" && MEMBERSHIP_LABELS[days]) return MEMBERSHIP_LABELS[days];
  if (group === "pass") {
    if (days === 1) return "Day pass";
    if (days === 7) return "Weekly";
    if (days === 15) return "Fortnight";
  }
  return plan.name.replace(/^\s*membership\s*[-–—:]\s*/i, "").trim() || plan.name;
}

/**
 * Price per month, rounded to the rupee. Divides by CALENDAR months, as the
 * boards do (Yearly ₹25,000 → ₹2,083 a month; Half-yearly → ₹3,000), so a
 * 365-day plan is 12 months, not 12.17.
 */
export function perMonth(plan: MgdPlan): number {
  const days = planDays(plan);
  if (days <= 0) return plan.price;
  const months = days >= 28 ? Math.max(1, Math.round(days / 30.4375)) : days / 30;
  return Math.round(plan.price / months);
}

/**
 * Sessions in a recovery pack: an explicit "12 sessions" (features first, then
 * the name), or a leading count in the name ("12 Sauna/Steam Pack"). Any other
 * number — a validity, a price — is not a session count.
 */
export function packSessions(plan: MgdPlan): number | null {
  for (const text of [...(plan.features ?? []), plan.name]) {
    const m = /(\d+)\s*sessions?\b/i.exec(text ?? "");
    if (m) return Number(m[1]);
  }
  const lead = /^\s*(?:free\s+)?(\d+)\s+(?:sauna|steam)/i.exec(plan.name);
  return lead ? Number(lead[1]) : null;
}

export interface GroupedPlans {
  memberships: MgdPlan[];
  passes: MgdPlan[];
  recovery: MgdPlan[];
}

export function groupPlans(input: MgdPlan[]): GroupedPlans {
  // Callers often merge both halves of the plans response; never list one twice.
  const seen = new Set<string>();
  const plans = input.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
  const byDays = (a: MgdPlan, b: MgdPlan) => planDays(a) - planDays(b) || a.price - b.price;
  const pick = (g: PlanGroup) => plans.filter((p) => planGroup(p) === g).sort(byDays);
  return {
    memberships: pick("membership"),
    passes: pick("pass"),
    recovery: pick("recovery"),
  };
}

/** Lowest per-month price among the memberships ("Best value"). */
export function bestValueId(memberships: MgdPlan[]): string | null {
  if (memberships.length < 2) return null;
  return memberships.reduce((best, p) => (perMonth(p) < perMonth(best) ? p : best)).id;
}

/**
 * "Most popular" needs active-member counts the Website API does not expose,
 * so it follows GymDesk's own `featured` flag. None featured → no sticker.
 */
export function popularId(memberships: MgdPlan[]): string | null {
  return memberships.find((p) => p.featured)?.id ?? null;
}

// ---------------------------------------------------------------------------
// Inclusions
// ---------------------------------------------------------------------------

/**
 * Inclusion lines normalised: the live plans spell the same thing several ways
 * ("Steam & Sauna- Once in a Week", "Steam & Sauna Once in a Week;").
 * Returns a stable key + display text, or null for an empty fragment.
 */
export function normaliseFeature(raw: string): { key: string; text: string } | null {
  const text = raw.replace(/[;,.]+$/g, "").replace(/\s+/g, " ").trim();
  if (!text) return null;
  const t = text.toLowerCase();
  if (/gym access/.test(t)) return { key: "gym", text: "Gym access" };
  if (/locker/.test(t)) return { key: "locker", text: "Lockers" };
  if (/parking/.test(t)) return { key: "parking", text: "Parking" };
  if (/group class/.test(t)) return { key: "classes", text: "Group classes" };
  if (/diet/.test(t)) return { key: "diet", text: "Diet consultation" };
  if (/steam|sauna/.test(t)) return { key: "steam", text: "Steam & sauna, once a week" };
  if (/\bbca\b/.test(t)) return { key: "bca", text: "BCA body scan" };
  if (/physio/.test(t)) return { key: "physio", text: "Physiotherapy" };
  if (/workout card/.test(t)) return { key: "card", text: "Workout card" };
  if (/\bpt\b|personal training/.test(t)) return { key: "pt", text: text };
  if (/^\d+\s*sessions?$/.test(t)) return null; // pack size, not an inclusion
  return { key: t.replace(/[^a-z0-9]+/g, "-"), text };
}

export function planFeatures(plan: MgdPlan): Array<{ key: string; text: string }> {
  const seen = new Set<string>();
  const out: Array<{ key: string; text: string }> = [];
  for (const raw of plan.features ?? []) {
    const f = normaliseFeature(raw);
    if (f && !seen.has(f.key)) {
      seen.add(f.key);
      out.push(f);
    }
  }
  return out;
}

/**
 * Card bullets: the first plan lists its inclusions (gym/lockers/parking
 * folded into one line, as drawn); each longer plan says "Everything in X"
 * plus only what it adds.
 */
export function cardBullets(plans: MgdPlan[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let previous: MgdPlan | null = null;
  for (const plan of plans) {
    const features = planFeatures(plan);
    if (!previous) {
      out.set(plan.id, foldBasics(features));
    } else {
      const had = new Set(planFeatures(previous).map((f) => f.key));
      const extra = features.filter((f) => !had.has(f.key)).map((f) => f.text);
      out.set(plan.id, [`Everything in ${planLabel(previous)}`, ...extra]);
    }
    previous = plan;
  }
  return out;
}

function foldBasics(features: Array<{ key: string; text: string }>): string[] {
  const basics = ["gym", "classes", "locker", "parking"];
  const present = basics.filter((k) => features.some((f) => f.key === k));
  const words: Record<string, string> = {
    gym: "Gym",
    classes: "classes",
    locker: "lockers",
    parking: "parking",
  };
  const rest = features.filter((f) => !basics.includes(f.key)).map((f) => f.text);
  if (present.length < 2) return features.map((f) => f.text);
  const line = present.map((k) => words[k]).join(", ");
  return [line.charAt(0).toUpperCase() + line.slice(1), ...rest];
}

export interface CompareRow {
  key: string;
  text: string;
  /** plan id → included */
  included: Record<string, boolean>;
}

/**
 * The compare table, built ONLY from inclusion lines GymDesk returns. Rows the
 * board draws from the policy manual (freeze, transfer, both gyms, free PT)
 * are not inclusions in the data and stay off until they are.
 */
export function compareRows(plans: MgdPlan[]): CompareRow[] {
  const order = ["gym", "locker", "parking", "classes", "diet", "steam", "bca", "physio", "card"];
  const rows = new Map<string, CompareRow>();
  for (const plan of plans) {
    for (const f of planFeatures(plan)) {
      const row = rows.get(f.key) ?? { key: f.key, text: f.text, included: {} };
      row.included[plan.id] = true;
      rows.set(f.key, row);
    }
  }
  // Fold gym/lockers/parking into one row when they always travel together.
  const merged: CompareRow[] = [];
  const basics = ["gym", "locker", "parking"].map((k) => rows.get(k)).filter(Boolean) as CompareRow[];
  const same =
    basics.length > 1 &&
    basics.every((r) =>
      plans.every((p) => Boolean(r.included[p.id]) === Boolean(basics[0].included[p.id])),
    );
  if (same) {
    merged.push({
      key: "basics",
      text: basics.map((r, i) => (i === 0 ? r.text : r.text.toLowerCase())).join(", "),
      included: basics[0].included,
    });
    for (const r of basics) rows.delete(r.key);
  }
  const sorted = [...rows.values()].sort((a, b) => {
    const ia = order.indexOf(a.key);
    const ib = order.indexOf(b.key);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return [...merged, ...sorted];
}
