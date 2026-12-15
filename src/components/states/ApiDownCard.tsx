import type { ReactNode } from "react";

import { GymContactActions } from "@/components/states/GymContactActions";
import { StateCard } from "@/components/states/StateCard";
import { cn } from "@/lib/cn";
import { telLink } from "@/lib/location-format";
import type { SiteLocation } from "@/lib/supabase/types";

/** Board 16 note 3: cached data older than this is not shown; the card is. */
export const STALE_LIMIT_MINUTES = 60;

/**
 * The gym's system (MyGymDesk) failed or timed out.
 *
 * Board 16, card 3, and its rule: "Show last cached data with 'updated N min
 * ago' if under 1 hour old, else this card." Pass `updatedMinutesAgo` when you
 * still have cached data to show:
 *
 *   - under 60 → a slim notice to put ABOVE the cached data;
 *   - 60 or more, or omitted → the full card, in place of the data.
 *
 * Visitor copy never names the platform ("the gym's system"), per the copy
 * rule in AccountView.
 *
 *   {degraded && <ApiDownCard location={location} updatedMinutesAgo={age} />}
 */
export function ApiDownCard({
  location,
  updatedMinutesAgo,
  eyebrow = "Live times unavailable",
  title = "Live times are taking a break",
  body,
  titleAs = "h2",
  className,
}: {
  location: SiteLocation | null | undefined;
  /** Age of the cached data you are still showing, in minutes. */
  updatedMinutesAgo?: number | null;
  eyebrow?: ReactNode;
  title?: ReactNode;
  body?: ReactNode;
  titleAs?: "h1" | "h2" | "h3" | "p";
  className?: string;
}) {
  const gym = location?.short_name;

  if (
    typeof updatedMinutesAgo === "number" &&
    Number.isFinite(updatedMinutesAgo) &&
    updatedMinutesAgo >= 0 &&
    updatedMinutesAgo < STALE_LIMIT_MINUTES
  ) {
    return (
      <StaleNotice
        minutes={Math.floor(updatedMinutesAgo)}
        location={location}
        className={className}
      />
    );
  }

  return (
    <StateCard
      eyebrow={eyebrow}
      title={title}
      titleAs={titleAs}
      actions={<GymContactActions location={location} />}
      className={className}
    >
      {body ??
        (gym
          ? `We couldn't reach the gym's system just now. Call or WhatsApp ${gym} to book.`
          : "We couldn't reach the gym's system just now. Call or WhatsApp the gym to book.")}
    </StateCard>
  );
}

function StaleNotice({
  minutes,
  location,
  className,
}: {
  minutes: number;
  location: SiteLocation | null | undefined;
  className?: string;
}) {
  const age = minutes < 1 ? "just now" : `${minutes} min ago`;
  const hasPhone = Boolean(location?.phone?.replace(/\D/g, ""));

  return (
    <div
      role="status"
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[14px] border border-[#F3DDA0] bg-warn-soft px-4 py-3 text-[14px] leading-[1.5] text-ink",
        className,
      )}
    >
      <span>
        <b className="font-semibold">Updated {age}.</b> We couldn&rsquo;t reach
        the gym&rsquo;s system just now, so this may be out of date.
      </span>
      {hasPhone && location ? (
        <a
          href={telLink(location)}
          className="inline-flex min-h-11 items-center text-[13px] font-bold uppercase tracking-[.08em] text-ink underline underline-offset-4"
        >
          Call to check
        </a>
      ) : null}
    </div>
  );
}
