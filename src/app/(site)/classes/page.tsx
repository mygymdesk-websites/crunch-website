import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";

import {
  ClassCatalog,
  ClassCatalogSkeleton,
  type CatalogEntry,
} from "@/components/classes/ClassCatalog";
import {
  categoryOptions,
  coachNames,
  lowestPrice,
  sessionOfType,
  whenSummary,
} from "@/components/classes/schedule-view";
import { PageHero } from "@/components/site/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { Container, Sticker } from "@/components/ui/Primitives";
import { getClassCatalog, getClassSessions } from "@/lib/content";
import { formatINR } from "@/lib/format";
import { publicClassTypes, publicSessions } from "@/lib/schedule";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { resolveLocation } from "@/lib/site-settings";
import type { SiteLocation } from "@/lib/supabase/types";

export const metadata: Metadata = {
  title: "Group classes",
  description:
    "Coached group classes at Crunch Fitness. Every class has a real coach and starts on the minute, and every membership includes them. Pick a class, see its times, or try one free.",
  alternates: { canonical: "/classes" },
};

export const revalidate = 900;

/**
 * /classes — the class types on at the selected gym (Classes board, 03).
 *
 * Split from the weekly timetable as drawn: that now lives at /timetable, and
 * each card's "See times" deep-links into it with the category pre-filtered.
 * A card appears only for a public class type with at least one session on
 * this gym's timetable, and its coach + "When" lines are built from those
 * sessions — so a class with no slot here never shows.
 */
export default async function ClassesPage() {
  const location = await resolveLocation((await cookies()).get(LOCATION_STORAGE_KEY)?.value);
  const [catalog, schedule] = await Promise.all([
    getClassCatalog(location),
    getClassSessions(location),
  ]);

  const sessions = publicSessions(schedule.data);
  const entries: CatalogEntry[] = [];
  for (const classType of publicClassTypes(catalog.data)) {
    const own = sessions.filter((s) => sessionOfType(classType, s));
    if (!own.length) continue;
    entries.push({
      classType,
      when: whenSummary(own),
      coaches: coachNames(own),
      dropIn: classType.priceNonMember > 0 ? classType.priceNonMember : lowestPrice(own),
    });
  }

  const dropIn = lowestPrice(entries.map((e) => ({ priceNonMember: e.dropIn })));
  const categories = categoryOptions(entries.map((e) => e.classType));

  return (
    <>
      <PageHero
        ghost="MOVE"
        crumbs={[{ label: "Classes" }]}
        eyebrow={`Group classes · ${location.short_name}`}
        title={
          <>
            Coached classes.
            <br />
            Pick your hour.
          </>
        }
        intro={
          <span className="text-ink">
            Every class has a real coach and starts on the minute.{" "}
            <strong>Included in every membership.</strong>
            {dropIn > 0 ? <> Not a member yet? Drop in for {formatINR(dropIn)}.</> : null}
          </span>
        }
      />

      <Container className="pb-12">
        {entries.length ? (
          <Suspense fallback={<ClassCatalogSkeleton />}>
            <ClassCatalog
              entries={entries}
              categories={categories}
              locationShortName={location.short_name}
            />
          </Suspense>
        ) : (
          <EmptyClasses location={location} degraded={catalog.degraded || schedule.degraded} />
        )}
      </Container>

      <Container className="pb-[72px]">
        <div className="flex flex-wrap items-center justify-between gap-5 rounded-card bg-ink p-7 text-white">
          <div>
            <Sticker>New here?</Sticker>
            <h2 className="m-0 mt-3.5 font-display text-[clamp(26px,3vw,32px)] font-bold uppercase leading-[1.02]">
              Your first class is free.
            </h2>
            <p className="m-0 mt-1.5 text-ink-text">
              Tell the coach it is your first time. They will look after you.
            </p>
          </div>
          <ButtonLink href="/free-trial">Book a free class</ButtonLink>
        </div>
      </Container>
    </>
  );
}

function EmptyClasses({ location, degraded }: { location: SiteLocation; degraded: boolean }) {
  return (
    <div className="rounded-card border-2 border-dashed border-cream-line px-6 py-14 text-center">
      <h2 className="m-0 font-display text-[clamp(24px,3vw,30px)] font-bold uppercase">
        {degraded ? "The class list is briefly unavailable" : `No classes on at ${location.short_name} yet`}
      </h2>
      <p className="mx-auto mb-6 mt-2 max-w-[48ch] text-[15px] text-muted">
        {degraded
          ? "We couldn't reach the gym's schedule just now. The classes are still running: try again shortly, or ask the desk."
          : "Classes appear here as soon as the studio timetable is published. Book a free trial and the team will walk you through what's on."}
      </p>
      <ButtonLink href="/free-trial">Book a free trial</ButtonLink>
    </div>
  );
}
