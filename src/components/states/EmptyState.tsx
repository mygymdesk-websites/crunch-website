import type { ReactNode } from "react";

import { StateCard } from "@/components/states/StateCard";

/**
 * "Nothing here (yet)": no classes that day, an empty shop, no orders.
 *
 * Board 16, card 2 — eyebrow, title, one muted line, then the way forward
 * ("See Monday", "Browse the shop"). Always give an action when there is
 * somewhere sensible to go; an empty state with no exit is a dead end.
 *
 *   <EmptyState
 *     eyebrow="No classes that day"
 *     title="No classes on Sunday"
 *     body="Next class: Mon 14 Dec, 06:30 Power Yoga."
 *     actions={<ButtonLink href="/timetable?day=mon" variant="ink">See Monday</ButtonLink>}
 *   />
 */
export function EmptyState({
  eyebrow,
  title,
  body,
  actions,
  titleAs = "h2",
  align = "left",
  tone = "default",
  bare = false,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  actions?: ReactNode;
  titleAs?: "h1" | "h2" | "h3" | "p";
  align?: "left" | "center";
  /** `danger` for "this failed" (payment didn't go through, couldn't load). */
  tone?: "default" | "warn" | "danger";
  bare?: boolean;
  className?: string;
}) {
  return (
    <StateCard
      eyebrow={eyebrow}
      title={title}
      titleAs={titleAs}
      actions={actions}
      align={align}
      tone={tone}
      bare={bare}
      className={className}
    >
      {body}
    </StateCard>
  );
}
