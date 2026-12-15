"use client";

import { useState } from "react";

import { SNAP_ITEM, SNAP_ROW } from "@/components/places/layout";
import { useLocation } from "@/components/providers/LocationProvider";
import { SessionCard } from "@/components/shared/SessionCard";
import { Chip } from "@/components/ui/Primitives";
import type { MgdClassSession } from "@/lib/mgd/types";

export interface BranchDay {
  /** ISO date in IST — stable key. */
  key: string;
  /** "Today", "Wed 16" */
  label: string;
  /** "Wednesday 16 December, 3 classes" */
  ariaLabel: string;
  items: Array<{ key: string; when: string; session: MgdClassSession }>;
}

/**
 * "Classes this week" on the Branch page (board note 4): one chip per day for
 * the next seven (sideways scroll on phones), then that day's sessions as the
 * shared class cards. Everything date-dependent — the chips and each card's
 * "Tomorrow · 08:00" — is computed on the server and arrives as props.
 */
export function BranchWeek({
  days,
  initialKey,
  slug,
}: {
  days: BranchDay[];
  initialKey: string;
  /** This page's gym. Booking a class here makes it the selected gym. */
  slug: string;
}) {
  const [activeKey, setActiveKey] = useState(initialKey);
  const { location, setLocationSlug } = useLocation();
  const day = days.find((d) => d.key === activeKey) ?? days[0];

  /**
   * The booking dialog names and phones the SELECTED gym, so "Save my spot"
   * on another gym's page first makes this gym the selected one — the same
   * rule the board gives for choosing a plan here (note 5).
   */
  function alignGym() {
    if (location.slug !== slug) setLocationSlug(slug);
  }

  return (
    <div>
      <div
        role="group"
        aria-label="Choose a day"
        className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {days.map((d) => (
          <Chip
            key={d.key}
            active={d.key === day.key}
            disabled={d.items.length === 0}
            aria-label={d.ariaLabel}
            onClick={() => setActiveKey(d.key)}
            className="shrink-0 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line-strong"
          >
            {d.label}
          </Chip>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {day.ariaLabel}
      </p>

      <div className={`${SNAP_ROW} mt-5 sm:grid-cols-2 lg:grid-cols-3 sm:gap-5`}>
        {day.items.map((item) => (
          <div key={item.key} className={`${SNAP_ITEM} flex`}>
            <SessionCard
              session={item.session}
              when={item.when}
              className="w-full"
              onBook={alignGym}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
