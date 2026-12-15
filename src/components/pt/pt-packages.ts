import type { MgdPlan } from "@/lib/mgd/types";
import { isRecoveryPack } from "@/lib/plans";
import { isTestItem } from "@/lib/schedule";

/**
 * Which GymDesk rows are genuine personal-training packages.
 *
 * NOT `getPtPlans()` as-is: that returns every "custom"-interval row, which
 * today is the Weekly and Fortnight passes plus a sauna pack — exactly what the
 * live /packages page wrongly listed under "Personal training packages" (the
 * client's fix list). A PT package is named as one ("PT …", "Personal
 * training …"), has a price, and is not a recovery pack or a test fixture.
 *
 * None exist on 15 Dec 2026, so the PT grid hides and the consult form leads.
 */
const PT_NAME = /\bpt\b|personal training/i;

export function isPtPackage(plan: MgdPlan): boolean {
  return (
    PT_NAME.test(plan.name) &&
    plan.price > 0 &&
    !isRecoveryPack(plan) &&
    !isTestItem(plan)
  );
}

/** PT packages from a plan list, cheapest first, de-duplicated by id. */
export function ptPackages(plans: MgdPlan[]): MgdPlan[] {
  const seen = new Set<string>();
  return plans
    .filter((p) => {
      if (seen.has(p.id) || !isPtPackage(p)) return false;
      seen.add(p.id);
      return true;
    })
    .sort((a, b) => a.price - b.price);
}

/**
 * Sessions in a PT package: an explicit "12 sessions" in the features or the
 * name. A bare number is not enough ("Level 1" is not one session), so this
 * returns null rather than guess.
 */
export function ptSessions(plan: MgdPlan): number | null {
  for (const text of [...(plan.features ?? []), plan.name]) {
    const m = /(\d+)\s*sessions?\b/i.exec(text ?? "");
    if (m && Number(m[1]) > 0) return Number(m[1]);
  }
  return null;
}

/** Display name: the GymDesk name without a "Membership -" style prefix. */
export function ptLabel(plan: MgdPlan): string {
  return plan.name.replace(/^\s*(membership|package)\s*[-–—:]\s*/i, "").trim() || plan.name;
}
