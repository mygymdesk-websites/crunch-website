"use client";

import { useState } from "react";

import { MembershipPurchaseModal } from "@/components/packages/MembershipPurchaseModal";
import { Button } from "@/components/ui/Button";
import { CheckIcon } from "@/components/ui/Icons";
import { Badge, Sticker } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import type { MgdPlan } from "@/lib/mgd/types";

export interface MembershipCardView {
  plan: MgdPlan;
  /** "Monthly", derived from the duration (planLabel). */
  label: string;
  /** "₹4,500" */
  price: string;
  /** "incl. GST · 30 days" / "incl. GST · ₹4,000 a month" */
  meta: string;
  bullets: string[];
  popular: boolean;
  best: boolean;
}

/**
 * Home "Pay once. Train daily." (Home board §6): four plan cards on desktop,
 * compact rows on phones (Mobile board). Every value is read from MyGymDesk on
 * the server; "Pick …" opens the existing purchase flow for that plan.
 */
export function HomeMemberships({
  cards,
  passes,
}: {
  cards: MembershipCardView[];
  /** "Day pass ₹500 · Weekly ₹2,000 · …", or null when there are no passes. */
  passes: string | null;
}) {
  const [selected, setSelected] = useState<MgdPlan | null>(null);

  return (
    <>
      {/* Desktop / tablet cards */}
      <ul className="hidden gap-6 pt-3.5 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <li
            key={card.plan.id}
            className={cn(
              "relative flex flex-col rounded-card p-[26px]",
              card.best ? "border-2 border-ink bg-cream" : "border border-card-line bg-white",
            )}
          >
            {card.popular || card.best ? (
              <div className="absolute right-[18px] top-[-14px] flex gap-2">
                {card.popular ? <Sticker>Most popular</Sticker> : null}
                {card.best ? <Sticker>Best value</Sticker> : null}
              </div>
            ) : null}
            <h3 className="mb-2.5 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text">
              {card.label}
            </h3>
            <div className="font-display text-[46px] font-bold uppercase leading-[1.02]">
              {card.price}
            </div>
            <div className="text-[13px] text-muted">{card.meta}</div>
            {card.bullets.length ? (
              <ul className="mb-5 mt-4 text-[14px]">
                {card.bullets.map((b) => (
                  <li key={b} className="my-1.5 flex gap-2">
                    <CheckIcon size={16} strokeWidth={2.6} className="mt-0.5 shrink-0 text-accent-text" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mb-5" />
            )}
            <Button
              variant={card.best ? "primary" : "ink"}
              block
              className="mt-auto"
              onClick={() => setSelected(card.plan)}
            >
              Pick {card.label}
            </Button>
          </li>
        ))}
      </ul>

      {/* Phone rows (Mobile board): label + incl. GST, price on the right. */}
      <ul className="m-0 grid list-none gap-2.5 p-0 sm:hidden">
        {cards.map((card) => (
          <li key={card.plan.id}>
            <button
              type="button"
              onClick={() => setSelected(card.plan)}
              aria-label={`Pick ${card.label}, ${card.price} incl. GST`}
              className={cn(
                "flex min-h-[64px] w-full cursor-pointer items-center justify-between gap-3 rounded-card px-4 py-3.5 text-left text-ink",
                card.best ? "border-2 border-ink bg-cream" : "border border-card-line bg-white",
              )}
            >
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <strong className="text-[15px]">{card.label}</strong>
                  {card.best ? <Badge tone="dark">Best value</Badge> : null}
                  {card.popular ? <Badge tone="accent">Most popular</Badge> : null}
                </span>
                <span className="block text-[12px] text-muted">incl. GST</span>
              </span>
              <span className="shrink-0 font-display text-[24px] font-bold">{card.price}</span>
            </button>
          </li>
        ))}
      </ul>

      {passes ? (
        <p className="mt-[22px] text-center text-[14px] text-muted">Just visiting? {passes}</p>
      ) : null}

      <MembershipPurchaseModal plan={selected} onClose={() => setSelected(null)} />
    </>
  );
}
