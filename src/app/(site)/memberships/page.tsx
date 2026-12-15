import type { Metadata } from "next";
import { cookies } from "next/headers";

import {
  CompareTable,
  MembershipCards,
  PtTeaser,
  RecoveryPacks,
  RenewalsFaq,
  ShortPasses,
} from "@/components/memberships/MembershipSections";
import { PlanQuiz } from "@/components/memberships/PlanQuiz";
import { PurchaseProvider } from "@/components/memberships/PurchaseProvider";
import { isPtPackage } from "@/components/pt/pt-packages";
import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Primitives";
import { getClassSessions, getPlans, getPtPlans } from "@/lib/content";
import type { MgdPlan } from "@/lib/mgd/types";
import { bestValueId, groupPlans, popularId } from "@/lib/plans";
import { publicSessions } from "@/lib/schedule";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { resolveLocation } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Memberships",
  description:
    "One price list, no joining fee. Monthly, quarterly, half-yearly and yearly memberships, short passes and sauna & steam packs, with a 30-second quiz to find your plan.",
  alternates: { canonical: "/memberships" },
};

export const revalidate = 900;

/** Every row once: `getPlans` and `getPtPlans` split the same response. */
function uniqueById(plans: MgdPlan[]): MgdPlan[] {
  const seen = new Set<string>();
  return plans.filter((p) => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
}

export default async function MembershipsPage() {
  const cookieStore = await cookies();
  const location = await resolveLocation(cookieStore.get(LOCATION_STORAGE_KEY)?.value);

  // `getPlans` drops the "custom"-interval rows (the Weekly and Fortnight
  // passes, the 1-session sauna pack) and `getPtPlans` returns only those; the
  // board groups by what a plan IS, so both halves go through `groupPlans`.
  // Genuine PT packages belong on /personal-training, not here.
  const [plansRes, packagesRes, sessionsRes] = await Promise.all([
    getPlans(location),
    getPtPlans(location),
    getClassSessions(location),
  ]);
  const all = uniqueById([...plansRes.data, ...packagesRes.data]);
  const { memberships, passes, recovery } = groupPlans(all.filter((p) => !isPtPackage(p)));
  const hasPtPackages = all.some(isPtPackage);
  const popular = popularId(memberships);
  const best = bestValueId(memberships);

  // "Classes" in the quiz names this week's class types at this gym.
  const classNames = [...new Set(publicSessions(sessionsRes.data).map((s) => s.name.trim()))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  const nothingForSale = memberships.length + passes.length + recovery.length === 0;
  const degraded = plansRes.degraded || packagesRes.degraded;

  return (
    <PurchaseProvider>
      <PageHero
        crumbs={[{ label: "Memberships" }]}
        eyebrow={`Memberships · ${location.short_name}`}
        title={
          <>
            One price list.
            <br />
            No joining fee.
          </>
        }
        intro="Every plan covers the full floor and group classes. Pay by UPI, card or netbanking through Razorpay. The GST invoice is emailed the same minute."
      />

      {memberships.length + passes.length > 0 ? (
        <PlanQuiz
          memberships={memberships}
          passes={passes}
          recovery={recovery}
          popularId={popular}
          bestValueId={best}
          classNames={classNames}
        />
      ) : null}

      {nothingForSale ? (
        <Container className="pt-14">
          <div className="rounded-card border border-dashed border-line-strong px-6 py-[60px] text-center">
            <h2 className="m-0 mb-2.5 font-display text-[24px] font-bold uppercase">
              {degraded ? "Prices are briefly unavailable" : "Plans for this gym are being set up"}
            </h2>
            <p className="mx-auto my-0 max-w-[46ch] text-[15px] text-muted">
              {degraded
                ? "We couldn't reach the gym's system just now. Please try again shortly, or call the desk and we'll quote you directly."
                : `Membership prices for ${location.short_name} are on their way. Call the gym and we'll quote you directly.`}
            </p>
          </div>
        </Container>
      ) : null}

      {memberships.length > 0 ? (
        <MembershipCards
          memberships={memberships}
          popularId={popular}
          bestValueId={best}
          gymName={location.short_name}
        />
      ) : null}

      {passes.length > 0 ? <ShortPasses passes={passes} /> : null}

      <CompareTable plans={[...passes, ...memberships]} />

      {recovery.length > 0 ? <RecoveryPacks packs={recovery} /> : null}

      <PtTeaser hasPackages={hasPtPackages} />

      <RenewalsFaq />
    </PurchaseProvider>
  );
}
