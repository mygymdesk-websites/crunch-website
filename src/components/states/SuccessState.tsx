import type { ReactNode } from "react";

import { StateCard, TickMark } from "@/components/states/StateCard";

/**
 * "Done": a form sent, a spot saved, an order placed.
 *
 * Board 16, card 7 ("Thanks, we'll call you"). Only show it once the thing has
 * actually happened — for payments that means after the webhook confirms, not
 * when the checkout widget closes (Main board, "Money").
 *
 * Say who will do what next, using real data — the selected gym's name, the
 * number the visitor typed — never a placeholder.
 *
 *   <SuccessState
 *     eyebrow="Form sent"
 *     title="Thanks, we'll call you"
 *     body={`The ${location.short_name} team will call ${formatPhone(phone)} within a working day.`}
 *   />
 */
export function SuccessState({
  eyebrow,
  title,
  body,
  actions,
  mark = true,
  titleAs = "h2",
  align = "left",
  bare = false,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  actions?: ReactNode;
  /** Show the red tick above the eyebrow. */
  mark?: boolean;
  titleAs?: "h1" | "h2" | "h3" | "p";
  align?: "left" | "center";
  bare?: boolean;
  className?: string;
}) {
  return (
    <StateCard
      role="status"
      mark={mark ? <TickMark /> : undefined}
      eyebrow={eyebrow}
      title={title}
      titleAs={titleAs}
      actions={actions}
      align={align}
      bare={bare}
      className={className}
    >
      {body}
    </StateCard>
  );
}
