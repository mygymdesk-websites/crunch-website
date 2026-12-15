import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";

import { buildWeek, categoryOptions, coachNames } from "@/components/classes/schedule-view";
import { Timetable, TimetableSkeleton } from "@/components/classes/Timetable";
import { PageHero } from "@/components/site/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { ArrowLink, Container } from "@/components/ui/Primitives";
import { getClassSessions } from "@/lib/content";
import { publicSessions } from "@/lib/schedule";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { resolveLocation } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Weekly timetable",
  description:
    "This week's group classes at Crunch Fitness: times, coaches and live spots for the next seven days. Save your spot online.",
  alternates: { canonical: "/timetable" },
};

/**
 * /timetable — the next seven days of classes at the selected gym (Timetable
 * board, 04). Split from /classes as drawn.
 *
 * Always starts TODAY in IST, never a past week. There is no "next week"
 * control on purpose: MyGymDesk returns a weekly template whose bookable id is
 * the NEXT occurrence, so a second week would show the same spots and book
 * this week's slot. The busy-hours chart is left out until MyGymDesk exposes
 * attendance by hour (settled decision).
 */
export default async function TimetablePage() {
  const location = await resolveLocation((await cookies()).get(LOCATION_STORAGE_KEY)?.value);
  const { data, degraded } = await getClassSessions(location);
  const sessions = publicSessions(data);

  // Dates depend on "now" in IST, so the week is built here, once.
  const days = buildWeek(sessions, location);
  const first = days[0];
  const last = days[days.length - 1];
  const range = `${first.dayShort} ${first.dateLabel} – ${last.dayShort} ${last.dateLabel}`;

  return (
    <>
      <PageHero
        crumbs={[{ label: "Timetable" }]}
        eyebrow={`This week · ${location.short_name}`}
        title="Weekly timetable"
        intro="Live from MyGymDesk. Spots update as members book."
        meta={range}
      />

      <Container className="pb-12">
        {sessions.length ? (
          <Suspense fallback={<TimetableSkeleton />}>
            <Timetable
              days={days}
              categories={categoryOptions(sessions)}
              coaches={coachNames(sessions).sort((a, b) => a.localeCompare(b))}
            />
          </Suspense>
        ) : (
          <div className="rounded-card border-2 border-dashed border-cream-line px-6 py-14 text-center">
            <h2 className="m-0 font-display text-[clamp(24px,3vw,30px)] font-bold uppercase">
              {degraded
                ? "The timetable is briefly unavailable"
                : `No classes scheduled at ${location.short_name} yet`}
            </h2>
            <p className="mx-auto mb-6 mt-2 max-w-[48ch] text-[15px] text-muted">
              {degraded
                ? "We couldn't reach the gym's schedule just now. The classes are still running: try again shortly, or call the desk."
                : "The timetable goes live once the studio schedule is published. Book a free trial and the team will tell you what's on."}
            </p>
            <ButtonLink href="/free-trial">Book a free trial</ButtonLink>
          </div>
        )}
      </Container>

      <Container className="pb-[72px]">
        <div className="grid gap-6 rounded-card border border-cream-line bg-cream p-[26px] md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <div>
            <h2 className="m-0 font-display text-[26px] font-bold uppercase leading-[1.05]">
              House rules, the short version
            </h2>
            <ul className="m-0 mt-3 grid gap-1 pl-[18px] text-[15px] leading-[1.7]">
              <li>Book up to 7 days ahead.</li>
              <li>Need to cancel? Do it more than 4 hours before the class starts.</li>
              <li>Doors close on the minute. 5+ minutes late? Catch the next one.</li>
            </ul>
          </div>
          <ArrowLink href="/classes">What each class is like</ArrowLink>
        </div>
      </Container>
    </>
  );
}
