"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";

import { MembershipPurchaseModal } from "@/components/packages/MembershipPurchaseModal";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/Button";
import type { MgdPlan } from "@/lib/mgd/types";

/**
 * One purchase dialog per page.
 *
 * The Memberships page has a buy button on every card, pass, add-on and the
 * quiz result. The cards themselves are server components; only the buttons
 * need the browser. This provider owns the single `MembershipPurchaseModal`
 * and hands each `BuyButton` a way to open it with its plan.
 */
const BuyContext = createContext<((plan: MgdPlan) => void) | null>(null);

export function PurchaseProvider({ children }: { children: ReactNode }) {
  const [plan, setPlan] = useState<MgdPlan | null>(null);
  // Stable, so the dialog's focus/scroll effect does not re-run on render.
  const close = useCallback(() => setPlan(null), []);

  return (
    <BuyContext.Provider value={setPlan}>
      {children}
      <MembershipPurchaseModal plan={plan} onClose={close} />
    </BuyContext.Provider>
  );
}

export function useBuyPlan(): (plan: MgdPlan) => void {
  const buy = useContext(BuyContext);
  if (!buy) throw new Error("useBuyPlan must be used within PurchaseProvider");
  return buy;
}

/** A button that opens the purchase dialog for one plan. */
export function BuyButton({
  plan,
  children,
  variant = "primary",
  size = "md",
  block = false,
  className,
  "aria-label": ariaLabel,
}: {
  plan: MgdPlan;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  const buy = useBuyPlan();
  return (
    <Button
      variant={variant}
      size={size}
      block={block}
      className={className}
      aria-label={ariaLabel}
      onClick={() => buy(plan)}
    >
      {children}
    </Button>
  );
}
