import type { ReactNode } from "react";

import { BuyButton } from "@/components/memberships/PurchaseProvider";
import { inclusionSummary, validityText } from "@/components/memberships/plan-copy";
import { ButtonLink } from "@/components/ui/Button";
import { CheckIcon } from "@/components/ui/Icons";
import { Container, Eyebrow, Heading, SectionHeader } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format";
import type { MgdPlan } from "@/lib/mgd/types";
import {
  compareRows,
  packSessions,
  perMonth,
  planDays,
  planLabel,
} from "@/lib/plans";

/**
 * The Memberships board, section by section. Server components: the only
 * interactive part of a card is its buy button (`BuyButton`, client), which
 * opens the one purchase dialog `PurchaseProvider` owns. Every section is
 * rendered by the page only when it has data.
 */

/** A page section: a labelled <section> around the 1240 container. */
function Block({
  id,
  labelledBy,
  className = "pb-4 pt-14",
  children,
}: {
  id?: string;
  labelledBy: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className="scroll-mt-24">
      <Container className={className}>{children}</Container>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 1 · Memberships
// ---------------------------------------------------------------------------

export function MembershipCards({
  memberships,
  popularId,
  bestValueId,
  gymName,
}: {
  memberships: MgdPlan[];
  popularId: string | null;
  bestValueId: string | null;
  gymName: string;
}) {
  return (
    <Block labelledBy="memberships-title">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2
          id="memberships-title"
          className="m-0 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text"
        >
          Memberships
        </h2>
        <span className="text-[13px] text-muted">Prices shown for {gymName}</span>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {memberships.map((plan) => {
          const label = planLabel(plan);
          const best = plan.id === bestValueId;
          const popular = plan.id === popularId;
          const days = planDays(plan);
          return (
            <article
              key={plan.id}
              className={cn(
                "relative flex flex-col rounded-card bg-white p-[26px]",
                best ? "border-2 border-accent" : "border border-card-line",
              )}
            >
              {popular ? (
                <span className="sticker absolute -top-4 left-5">Most popular</span>
              ) : null}
              {best ? (
                <span className="absolute right-[18px] top-[18px] inline-flex items-center rounded-pill bg-accent px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[.08em] text-ink">
                  Best value
                </span>
              ) : null}
              <h3 className="m-0 mb-2.5 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text">
                {label}
              </h3>
              <div className="font-display text-[clamp(44px,4vw,52px)] font-bold uppercase leading-[1.02]">
                {formatINR(plan.price)}
              </div>
              <div className="text-[13px] text-muted">
                incl. GST
                {days > 0 ? ` · ${days} days` : ""}
                {days >= 30 ? ` · ${formatINR(perMonth(plan))}/month` : ""}
              </div>
              <div className="mt-auto pt-5">
                <BuyButton plan={plan} variant={best ? "primary" : "ink"} block>
                  Choose {label}
                </BuyButton>
              </div>
            </article>
          );
        })}
      </div>

      <p className="m-0 mt-[18px] text-center text-[14px] text-muted">
        GST invoice emailed after purchase · Renew from the Member App in two taps
      </p>
    </Block>
  );
}

// ---------------------------------------------------------------------------
// 2 · Short passes
// ---------------------------------------------------------------------------

export function ShortPasses({ passes }: { passes: MgdPlan[] }) {
  return (
    <Block labelledBy="passes-title">
      <SectionHeader eyebrow="Short passes" title="Just visiting?" id="passes-title" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {passes.map((plan) => {
          const label = planLabel(plan);
          const validity = validityText(plan);
          const summary = inclusionSummary(plan);
          return (
            <article key={plan.id} className="flex flex-col rounded-card border border-card-line bg-white p-5">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="m-0 text-[15px] font-bold">{label}</h3>
                <span className="font-display text-[26px] font-bold leading-none">
                  {formatINR(plan.price)}
                </span>
              </div>
              <p className="m-0 mb-3.5 mt-1.5 text-[13px] text-muted">
                {[validity, summary].filter(Boolean).join(" · ")}
              </p>
              <div className="mt-auto flex items-center justify-between gap-3">
                <BuyButton plan={plan} variant="outline" aria-label={`Buy ${label}`}>
                  Buy
                </BuyButton>
                <span className="text-[12px] text-muted">incl. GST</span>
              </div>
            </article>
          );
        })}
      </div>
    </Block>
  );
}

// ---------------------------------------------------------------------------
// 3 · Compare
// ---------------------------------------------------------------------------

/**
 * Rows come ONLY from the inclusion lines GymDesk returns (`compareRows`).
 * The board's freeze / transfer / both-gyms / free-PT rows are policy-manual
 * values the client has not confirmed, so they are not drawn.
 */
export function CompareTable({ plans }: { plans: MgdPlan[] }) {
  const rows = compareRows(plans);
  if (rows.length === 0 || plans.length < 2) return null;

  return (
    <Block labelledBy="compare-title">
      <SectionHeader eyebrow="Compare" title="What each option includes" id="compare-title" />
      <p className="m-0 mb-2 text-[12px] text-muted lg:hidden">
        Swipe sideways to see every plan.
      </p>
      {/* `relative` makes the scroller the containing block for the cells'
          sr-only labels (position: absolute); without it they escape and
          widen the whole page on phones. */}
      <div
        className="relative overflow-x-auto"
        role="region"
        tabIndex={0}
        aria-label="Plan comparison, scrolls sideways"
      >
        <table className="w-full min-w-[980px] border-collapse text-[14px]">
          <caption className="sr-only">What each plan includes</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-[1] border-b border-line bg-white px-3.5 py-3 text-left text-[11px] font-semibold uppercase tracking-[.12em] text-muted"
              >
                Included
              </th>
              {plans.map((plan) => {
                const short = planDays(plan) < 30;
                return (
                  <th
                    key={plan.id}
                    scope="col"
                    className="border-b border-line px-3.5 py-3 text-center text-[11px] font-semibold uppercase tracking-[.12em] text-muted"
                  >
                    {planLabel(plan)}
                    {short ? ` ${formatINR(plan.price)}` : ""}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th
                  scope="row"
                  className="sticky left-0 z-[1] max-w-[46vw] border-b border-line bg-white px-3.5 py-3 text-left font-semibold"
                >
                  {row.text}
                </th>
                {plans.map((plan) => (
                  <td key={plan.id} className="border-b border-line px-3.5 py-3 text-center">
                    {row.included[plan.id] ? (
                      <>
                        <CheckIcon size={16} strokeWidth={2.6} className="inline-block text-accent-text" />
                        <span className="sr-only">Included</span>
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">—</span>
                        <span className="sr-only">Not included</span>
                      </>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Block>
  );
}

// ---------------------------------------------------------------------------
// 4 · Recovery add-ons
// ---------------------------------------------------------------------------

/**
 * Sauna & steam packs as a compact table with their VALIDITY. The live page
 * labelled them "per month / per quarter / per year", which reads like a
 * subscription (board note 4) — so `intervalLabel` is never used here.
 */
export function RecoveryPacks({ packs }: { packs: MgdPlan[] }) {
  return (
    <Block id="recovery" labelledBy="recovery-title" className="grid gap-8 pb-4 pt-14 lg:grid-cols-2">
      <div className="min-w-0">
        <Eyebrow>Recovery add-ons</Eyebrow>
        <Heading id="recovery-title">Sauna &amp; steam packs</Heading>
        <p className="m-0 mt-3 max-w-[56ch] text-muted">
          Ease soreness and unwind after training. One session per visit. Unused
          sessions expire at the end of validity. Not advised with medical
          conditions or in pregnancy.
        </p>
      </div>
      <div className="min-w-0">
        <div className="rounded-card border border-card-line bg-white px-4 py-2 sm:px-5">
          <table className="w-full border-collapse text-[14px]">
            <caption className="sr-only">Sauna and steam packs, prices incl. GST</caption>
            <thead className="sr-only">
              <tr>
                <th scope="col">Pack</th>
                <th scope="col">Validity</th>
                <th scope="col">Price</th>
                <th scope="col">Buy</th>
              </tr>
            </thead>
            <tbody>
              {packs.map((plan, i) => {
                const sessions = packSessions(plan);
                const name = sessions
                  ? `${sessions} ${sessions === 1 ? "session" : "sessions"}`
                  : planLabel(plan);
                const days = planDays(plan);
                const valid = days > 0 ? `Valid ${days} ${days === 1 ? "day" : "days"}` : "";
                const border = i < packs.length - 1 ? "border-b border-line" : "";
                return (
                  <tr key={plan.id}>
                    <th scope="row" className={cn("py-3 pr-3 text-left font-semibold", border)}>
                      {name}
                      {valid ? (
                        <span className="block text-[12px] font-normal text-muted sm:hidden">{valid}</span>
                      ) : null}
                    </th>
                    <td className={cn("hidden py-3 pr-3 sm:table-cell", border)}>{valid}</td>
                    <td className={cn("py-3 pr-3 text-right font-bold", border)}>
                      {formatINR(plan.price)}
                    </td>
                    <td className={cn("py-2 text-right", border)}>
                      <BuyButton plan={plan} variant="outline" aria-label={`Buy ${name}`}>
                        Buy
                      </BuyButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="m-0 mt-2.5 text-[12px] text-muted">Prices incl. GST.</p>
      </div>
    </Block>
  );
}

// ---------------------------------------------------------------------------
// 5 · PT teaser
// ---------------------------------------------------------------------------

export function PtTeaser({ hasPackages }: { hasPackages: boolean }) {
  return (
    <Block labelledBy="pt-teaser-title">
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-card bg-ink p-7 text-white">
        <div className="min-w-0">
          <Eyebrow onInk>Personal training</Eyebrow>
          <h2
            id="pt-teaser-title"
            className="m-0 font-display text-[clamp(24px,2.6vw,32px)] font-bold uppercase leading-[1.05] tracking-[.01em]"
          >
            One-to-one coaching, on top of your plan.
          </h2>
          <p className="m-0 mt-1.5 text-ink-text">
            Coach assigned after a fitness assessment. Sessions are 60 minutes.
          </p>
        </div>
        {/* "See PT packages" only when GymDesk has some to see. */}
        <ButtonLink href={hasPackages ? "/personal-training" : "/personal-training#consult"}>
          {hasPackages ? "See PT packages" : "Book a free consult"}
        </ButtonLink>
      </div>
    </Block>
  );
}

// ---------------------------------------------------------------------------
// 6 · Renewals + FAQ
// ---------------------------------------------------------------------------

/**
 * Static copy from the board. Every FAQ the board marks [CONFIRM] — joining
 * fee + GST wording, both gyms, pausing, plan start — is left out until Crunch
 * settles it (Overview board, "Rules that disagree"). "Every plan includes
 * group classes" is the one Crunch has confirmed.
 */
const FAQS = [
  {
    q: "Do all plans include group classes?",
    a: "Yes. Every plan covers the full floor and all group classes.",
  },
  {
    q: "Do you take UPI?",
    a: "Yes. UPI, cards and netbanking, all through Razorpay.",
  },
];

export function RenewalsFaq() {
  return (
    <Block labelledBy="renewals-title" className="grid gap-10 pb-[72px] pt-14 lg:grid-cols-2">
      <div className="min-w-0">
        <Eyebrow>Renewals</Eyebrow>
        <Heading id="renewals-title">Renewing takes two taps</Heading>
        <p className="m-0 mt-3 max-w-[56ch] text-muted">
          We send a WhatsApp reminder seven days before your plan ends, with a payment
          link. Renew before it lapses and you keep your rate for another term, even if
          prices have gone up.
        </p>
      </div>
      <div className="min-w-0">
        {FAQS.map((faq) => (
          <details key={faq.q} className="group border-b border-line py-[18px]">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-bold [&::-webkit-details-marker]:hidden">
              {faq.q}
              <span
                aria-hidden="true"
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-line-strong text-[16px] leading-none transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="m-0 mt-2.5 text-muted">{faq.a}</p>
          </details>
        ))}
      </div>
    </Block>
  );
}
