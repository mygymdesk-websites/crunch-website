import Link from "next/link";

import { BuyButton } from "@/components/memberships/PurchaseProvider";
import { ptLabel, ptSessions } from "@/components/pt/pt-packages";
import { Container, Eyebrow } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format";
import type { MgdPlan } from "@/lib/mgd/types";

/**
 * PT packages from GymDesk (Personal training board, note 1). Rendered only
 * when GymDesk has genuine PT packages — there are none on 15 Dec 2026, so
 * the page leads with the consult form.
 *
 * Per-session price is computed. Validity is deliberately NOT printed: the
 * policy manual (12 sessions in 30 days … 36 in 75) and the live site (six
 * months) disagree, and Crunch has not decided (board note 2, CONFLICT).
 */
export function PtPackages({ packages }: { packages: MgdPlan[] }) {
  return (
    <section aria-labelledby="pt-packages-title">
      <Container className="pb-4">
        <h2
          id="pt-packages-title"
          className="m-0 mb-5 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text"
        >
          Packages
        </h2>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((plan) => {
            const label = ptLabel(plan);
            const sessions = ptSessions(plan);
            const perSession = sessions ? Math.round(plan.price / sessions) : null;
            return (
              <article
                key={plan.id}
                className={cn(
                  "flex flex-col rounded-card bg-white p-[26px]",
                  plan.featured ? "border-2 border-accent" : "border border-card-line",
                )}
              >
                <h3 className="m-0 mb-2.5 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text">
                  {label}
                </h3>
                {plan.description ? (
                  <p className="m-0 mb-3 text-[14px] text-muted">{plan.description}</p>
                ) : null}
                <div className="font-display text-[clamp(40px,4vw,48px)] font-bold uppercase leading-[1.02]">
                  {formatINR(plan.price)}
                </div>
                <div className="text-[13px] text-muted">
                  incl. GST
                  {sessions ? ` · ${sessions} ${sessions === 1 ? "session" : "sessions"}` : ""}
                  {perSession && sessions && sessions > 1 ? ` · ${formatINR(perSession)}/session` : ""}
                </div>
                <div className="mt-auto pt-5">
                  <BuyButton plan={plan} variant={plan.featured ? "primary" : "ink"} block>
                    {sessions ? `Buy ${sessions} ${sessions === 1 ? "session" : "sessions"}` : `Buy ${label}`}
                  </BuyButton>
                  <Link
                    href="#consult"
                    className="mt-2 block py-2 text-center text-[13px] font-semibold text-ink underline underline-offset-2"
                  >
                    Or book a free consult
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        <p className="m-0 mt-[18px] text-center text-[14px] text-muted">
          Buying PT needs an active membership.{" "}
          <Link href="/memberships" className="font-semibold text-ink underline underline-offset-2">
            See memberships
          </Link>
        </p>
      </Container>
    </section>
  );
}

/**
 * "How it works", minus what the boards contradict: step 1 is the consult
 * rather than "every new member gets two PT sessions" (not every plan includes
 * them in GymDesk), and step 3 drops "cancel 24 h ahead" (PT rules CONFLICT).
 */
const STEPS = [
  {
    title: "Free consult",
    body: "Tell a coach your goals and any injuries. They suggest where to start.",
  },
  {
    title: "Pick your coach",
    body: "Ask for a coach by name, or let the desk match you. You can switch through the front desk.",
  },
  {
    title: "Book each session",
    body: "Book your slots in the app or at the desk.",
  },
  {
    // The board adds "validity" and "your account": validity is a CONFLICT,
    // and the member account has no PT data yet (dashboard is a follow-up).
    title: "Track it",
    body: "Sessions left show in the CrunchX app.",
  },
];

export function PtHowItWorks() {
  return (
    <section aria-labelledby="pt-how-title">
      <Container className="pb-4 pt-14">
        <div className="mb-7">
          <Eyebrow>How it works</Eyebrow>
          <h2
            id="pt-how-title"
            className="m-0 font-display text-[clamp(30px,4.4vw,40px)] font-bold uppercase leading-[1.02] tracking-[.01em]"
          >
            From first session to results
          </h2>
        </div>
        <ol className="m-0 grid list-none gap-8 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <div
                aria-hidden="true"
                className="font-display text-[40px] font-bold leading-none text-accent"
              >
                {String(i + 1).padStart(2, "0")}
              </div>
              <h3 className="m-0 mt-1 text-[17px] font-bold">{step.title}</h3>
              <p className="m-0 mt-1.5 text-[14px] text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
