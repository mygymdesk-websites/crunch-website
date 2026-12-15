"use client";

import { useState } from "react";

import { MembershipPurchaseModal } from "@/components/packages/MembershipPurchaseModal";
import { SNAP_ITEM, SNAP_ROW } from "@/components/places/layout";
import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Primitives";
import { formatINR } from "@/lib/format";
import type { MgdPlan } from "@/lib/mgd/types";
import { planLabel } from "@/lib/plans";

/**
 * "Plans at this gym" (Branch board, note 5): compact membership cards, price
 * incl. GST, "Choose …" into the existing purchase flow. Choosing a plan here
 * also makes this gym the selected one, so the purchase, the header and the
 * confirmation all name the gym the visitor was looking at.
 */
export function BranchPlans({ plans, slug }: { plans: MgdPlan[]; slug: string }) {
  const { location, setLocationSlug } = useLocation();
  const [chosen, setChosen] = useState<MgdPlan | null>(null);

  function choose(plan: MgdPlan) {
    if (location.slug !== slug) setLocationSlug(slug);
    setChosen(plan);
  }

  return (
    <>
      <ul
        className={`${SNAP_ROW} m-0 list-none sm:grid-cols-[repeat(auto-fit,minmax(260px,1fr))]`}
      >
        {plans.map((plan) => {
          const label = planLabel(plan);
          return (
            <li
              key={plan.id}
              className={`${SNAP_ITEM} rounded-card border border-card-line bg-white p-5`}
            >
              <Eyebrow as="p">{label}</Eyebrow>
              <div className="font-display text-[34px] font-bold leading-none tracking-[.01em]">
                {formatINR(plan.price)}
              </div>
              <div className="mb-3.5 mt-1 text-[13px] text-muted">
                incl. GST{plan.intervalLabel ? ` · ${plan.intervalLabel}` : ""}
              </div>
              <Button variant="ink" block onClick={() => choose(plan)}>
                Choose {label}
              </Button>
            </li>
          );
        })}
      </ul>

      <MembershipPurchaseModal plan={chosen} onClose={() => setChosen(null)} />
    </>
  );
}
