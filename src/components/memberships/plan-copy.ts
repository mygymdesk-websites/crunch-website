import { formatINR } from "@/lib/format";
import type { MgdPlan } from "@/lib/mgd/types";
import { perMonth, planDays, planFeatures, planLabel } from "@/lib/plans";

/**
 * Wording for the Memberships page, built from plan data.
 *
 * Pure (no React, no server-only imports) so the server cards and the
 * client-side quiz phrase a plan the same way. Nothing here asserts a policy
 * the client has not confirmed: freeze rules, both-gym access and PT validity
 * stay off the page until Crunch decides them.
 */

/** "a", "a and b", "a, b and c". */
export function listJoin(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** "Steam & sauna" → "steam & sauna", but "BCA body scan" stays. */
function lowerFirst(text: string): string {
  return /^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

/** "One visit", "7 days", "" when GymDesk has no duration. */
export function validityText(plan: MgdPlan): string {
  const days = planDays(plan);
  if (days === 1) return "One visit";
  return days > 0 ? `${days} days` : "";
}

const SHORT_WORDS: Record<string, string> = {
  gym: "gym",
  classes: "classes",
  locker: "lockers",
  parking: "parking",
  diet: "diet consult",
  steam: "steam & sauna",
  bca: "BCA scan",
  card: "workout card",
  physio: "physio",
};
const SUMMARY_ORDER = ["gym", "classes", "locker", "parking", "diet", "steam", "bca", "card", "physio"];

function rank(key: string): number {
  const i = SUMMARY_ORDER.indexOf(key);
  return i < 0 ? 99 : i;
}

/** "gym, classes, lockers, parking, diet consult", from GymDesk inclusions. */
export function inclusionSummary(plan: MgdPlan): string {
  return planFeatures(plan)
    .sort((a, b) => rank(a.key) - rank(b.key))
    .map((f) => SHORT_WORDS[f.key] ?? lowerFirst(f.text))
    .join(", ");
}

/** How an inclusion reads inside a sentence ("Includes a, b and c."). */
const IN_SENTENCE: Record<string, string> = {
  diet: "diet consultation",
  steam: "weekly steam & sauna",
  bca: "a BCA body scan",
  card: "a workout card",
  physio: "physiotherapy",
};

/** Inclusions beyond the floor itself (gym, lockers, parking, classes). */
function notableInclusions(plan: MgdPlan): string[] {
  const basics = new Set(["gym", "locker", "parking", "classes"]);
  return planFeatures(plan)
    .filter((f) => !basics.has(f.key))
    .sort((a, b) => rank(a.key) - rank(b.key))
    .map((f) => IN_SENTENCE[f.key] ?? lowerFirst(f.text));
}

function hasFeature(plan: MgdPlan, key: string): boolean {
  return planFeatures(plan).some((f) => f.key === key);
}

// ---------------------------------------------------------------------------
// The plan quiz (Memberships board, note 0)
// ---------------------------------------------------------------------------

export const QUIZ_QUESTIONS = [
  { key: "often", label: "1. How often will you train?", options: ["1–2 times a week", "3–4 times", "5+ times"] },
  { key: "long", label: "2. How long are you in for?", options: ["Just trying", "A few months", "I am committed"] },
  { key: "love", label: "3. Anything you would love?", options: ["Classes", "A coach", "Steam & sauna"] },
] as const;

export type QuizAnswers = { often: number; long: number; love: number };

/**
 * The board's rules, as plan lengths: just trying → Monthly (or a Day pass
 * at 1–2× a week); a few months → Quarterly; committed → Yearly at 5+× a
 * week, else Half-yearly.
 */
export function targetDays({ often, long }: QuizAnswers): number {
  if (long === 0) return often === 0 ? 1 : 30;
  if (long === 1) return 90;
  return often === 2 ? 365 : 180;
}

/**
 * The plan for a target length: an exact match, else the nearest one GymDesk
 * actually sells (a missing Half-yearly falls back to Quarterly, a missing
 * Day pass to the shortest pass). Null only when nothing is for sale.
 */
export function pickPlan(
  target: number,
  memberships: MgdPlan[],
  passes: MgdPlan[],
): MgdPlan | null {
  const pool =
    target < 30
      ? [...passes, ...memberships]
      : memberships.length > 0
        ? memberships
        : passes;
  if (pool.length === 0) return null;
  return pool.reduce((best, p) =>
    Math.abs(planDays(p) - target) < Math.abs(planDays(best) - target) ? p : best,
  );
}

/** "₹12,000 · ₹4,000 a month", "₹500 a visit", "₹2,000 · 7 days". */
export function quizPriceLine(plan: MgdPlan): string {
  const days = planDays(plan);
  const price = formatINR(plan.price);
  if (days === 1) return `${price} a visit`;
  if (days > 30) return `${price} · ${formatINR(perMonth(plan))} a month`;
  if (days > 0 && days < 30) return `${price} · ${days} days`;
  return price;
}

/** Why this plan, in a sentence or two — every claim backed by the data. */
export function quizWhy(
  plan: MgdPlan,
  ctx: { popularId: string | null; bestValueId: string | null; memberships: MgdPlan[] },
): string {
  const days = planDays(plan);
  const parts: string[] = [];

  if (ctx.popularId === plan.id) parts.push("Our most popular plan.");

  if (days === 1) parts.push("Dipping a toe in? Pay per visit and see how it feels.");
  else if (days > 0 && days < 30) parts.push("A short pass to see how it feels before you commit.");
  else if (days === 30) parts.push("A month to build the habit, without a long commitment.");
  else if (days === 90) parts.push("Long enough to see real change.");
  else if (days === 180) parts.push("Six months of steady training.");
  else if (days === 365) parts.push("You are here most days, so a full year makes sense.");
  else parts.push("A good fit for how you want to train.");

  const monthly = ctx.memberships.find((p) => planDays(p) === 30);
  if (ctx.bestValueId === plan.id) {
    parts.push("It has the lowest price per month of any plan.");
  } else if (days > 30 && monthly && perMonth(plan) < perMonth(monthly)) {
    parts.push("It costs less per month than paying monthly.");
  }

  const notable = notableInclusions(plan);
  if (notable.length > 0) parts.push(`Includes ${listJoin(notable)}.`);
  else if (hasFeature(plan, "classes")) parts.push("Group classes included.");

  return parts.join(" ");
}

export interface QuizExtra {
  text: string;
  link?: { href: string; label: string };
}

/** The cream note under the result, for question 3. */
export function quizExtra(
  love: number,
  plan: MgdPlan,
  ctx: { classNames: string[]; recovery: MgdPlan[] },
): QuizExtra {
  const label = planLabel(plan);

  if (love === 1) {
    const pt = planFeatures(plan).find((f) => f.key === "pt");
    return {
      text: pt
        ? `You picked a coach: ${label} includes ${lowerFirst(pt.text)}. One-to-one personal training sits on top of any plan.`
        : "You picked a coach: one-to-one personal training sits on top of any plan.",
      link: { href: "/personal-training", label: "See personal training" },
    };
  }

  if (love === 2) {
    const steam = planFeatures(plan).find((f) => f.key === "steam");
    const cheapest = ctx.recovery.length
      ? ctx.recovery.reduce((a, b) => (b.price < a.price ? b : a))
      : null;
    const included = steam
      ? `You picked steam: ${label} includes ${IN_SENTENCE.steam}.`
      : `You picked steam: steam & sauna is not part of ${label}.`;
    if (!cheapest) return { text: included };
    return {
      text: `${included} ${steam ? "Want more? " : ""}Sauna & steam packs start at ${formatINR(cheapest.price)}.`,
      link: { href: "#recovery", label: "See the packs" },
    };
  }

  // Classes — "every plan includes group classes" is confirmed by Crunch
  // (Overview board, "Rules that disagree").
  return {
    text: ctx.classNames.length
      ? `You picked classes: every plan includes all group classes. ${listJoin(ctx.classNames)} this week.`
      : "You picked classes: every plan includes all group classes.",
    link: ctx.classNames.length ? undefined : { href: "/classes", label: "See classes" },
  };
}
