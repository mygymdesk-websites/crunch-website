"use client";

import { useState } from "react";

import { BookingModal } from "@/components/classes/BookingModal";
import { Button } from "@/components/ui/Button";
import { SweatDots } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import type { MgdClassSession } from "@/lib/mgd/types";
import { categoryStyle, spots, spotsText } from "@/lib/schedule";

/**
 * The tinted "Coming up" class card (Home board §4, Mobile board, Branch
 * page): category tint header with the class name and when, then blurb,
 * coach, sweat level, spots left and "Save my spot".
 *
 * `when` is formatted by the SERVER (it depends on "now" in IST), so the
 * card never disagrees with itself between server and client render.
 *
 * "Save my spot" opens the existing booking flow, which re-resolves the
 * session id fresh before quoting and shows the designed "pay at the desk"
 * state while online payment is off.
 */
export function SessionCard({
  session,
  when,
  compact = false,
  className,
  onBook,
}: {
  session: MgdClassSession;
  /** "Tomorrow · 08:00" */
  when: string;
  /** Mobile row variant: no blurb, coach + spots on one line. */
  compact?: boolean;
  className?: string;
  /** Called just before the booking panel opens (e.g. to select this gym). */
  onBook?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const style = categoryStyle(session.sport);
  const sp = spots(session);
  const spotsTone =
    sp.state === "full" ? "text-danger" : sp.state === "low" ? "text-warn" : "text-ok";

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-card border border-card-line bg-white",
        className,
      )}
    >
      <div
        className={cn(compact ? "px-4 pb-3.5 pt-3.5" : "min-h-[130px] px-5 pb-4 pt-5")}
        style={{ background: style.bg }}
      >
        <span
          className="inline-flex items-center rounded-pill bg-white px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[.08em]"
          style={{ color: style.fg }}
        >
          {style.label}
        </span>
        <h3
          className={cn(
            "m-0 font-display font-bold uppercase leading-[1.02] text-ink",
            compact ? "mt-2 text-[24px]" : "mt-3.5 text-[30px]",
          )}
        >
          {session.name}
        </h3>
        <p className="m-0 text-[13px] font-semibold" style={{ color: style.fg }}>
          {when}
        </p>
      </div>

      <div className={cn("flex flex-1 flex-col gap-2.5", compact ? "px-4 py-3" : "px-5 py-[18px]")}>
        {!compact && session.description ? (
          <p className="m-0 line-clamp-2 text-[14px] text-muted">{session.description}</p>
        ) : null}
        {compact ? (
          <p className="m-0 text-[12px] text-muted">
            {session.instructorName ? `with ${session.instructorName.split(/\s+/)[0]} · ` : ""}
            {sp.state === "full" ? "Full" : `${sp.left} spots`}
          </p>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
            {session.instructorName ? (
              <span>
                with <strong>{session.instructorName}</strong>
              </span>
            ) : (
              <span />
            )}
            <SweatDots level={session.intensity} />
          </div>
        )}
        <div
          className={cn(
            "mt-auto flex items-center gap-3",
            compact ? "pt-1" : "flex-wrap justify-between pt-1",
          )}
        >
          {compact ? null : (
            <span className={cn("text-[13px] font-bold", spotsTone)}>{spotsText(session)}</span>
          )}
          {/* The Website API has no waitlist call yet, so a full class says so
              plainly instead of opening a flow that cannot finish. */}
          <Button
            variant="ink"
            size="sm"
            block={compact}
            disabled={sp.state === "full"}
            onClick={() => {
              onBook?.();
              setOpen(true);
            }}
            aria-label={
              sp.state === "full"
                ? `${session.name}, ${when}: full`
                : `Save my spot in ${session.name}, ${when}`
            }
          >
            {sp.state === "full" ? "Full" : "Save my spot"}
          </Button>
        </div>
      </div>

      <BookingModal session={open ? session : null} open={open} onClose={() => setOpen(false)} />
    </article>
  );
}
