import type { ReactNode } from "react";

import { GymContactActions } from "@/components/states/GymContactActions";
import { StateCard } from "@/components/states/StateCard";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * True once the gym has a MyGymDesk branch UUID in site_settings — the filter
 * every class, plan and stock read depends on (admin note: "Required before
 * this gym's classes, plans and stock can be filtered").
 */
export function isGymSetUp(location: SiteLocation | null | undefined): boolean {
  return Boolean(location?.mgd_location_id?.trim());
}

/**
 * Board 16, card 6: a gym with no branch UUID yet. Show this instead of the
 * classes / plans / stock section, so a new gym never shows another gym's
 * timetable or an unfiltered list.
 *
 *   {!isGymSetUp(location) ? <GymNotSetUpCard location={location} /> : <Timetable … />}
 */
export function GymNotSetUpCard({
  location,
  subject = "Classes, plans and stock",
  eyebrow = "Coming soon",
  title = "Coming soon at this gym",
  body,
  titleAs = "h2",
  className,
}: {
  location: SiteLocation | null | undefined;
  /** What is missing, to tailor the line: "Classes", "Plans", "Stock"… */
  subject?: string;
  eyebrow?: ReactNode;
  title?: ReactNode;
  body?: ReactNode;
  titleAs?: "h1" | "h2" | "h3" | "p";
  className?: string;
}) {
  const gym = location?.short_name;
  const plural = /,| and /.test(subject) || /s$/i.test(subject.trim());
  return (
    <StateCard
      eyebrow={eyebrow}
      title={title}
      titleAs={titleAs}
      actions={<GymContactActions location={location} contactLink />}
      className={className}
    >
      {body ??
        `${subject} for ${gym ?? "this gym"} ${plural ? "are" : "is"} coming soon. Until then, call or WhatsApp the desk and the team will help.`}
    </StateCard>
  );
}
