import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BranchHero } from "@/components/branch/BranchHero";
import { BranchPlans } from "@/components/branch/BranchPlans";
import { BranchWeek, type BranchDay } from "@/components/branch/BranchWeek";
import { branchJsonLd, jsonLdString } from "@/components/branch/branch-schema";
import { HoursTable } from "@/components/places/HoursTable";
import { MapEmbed } from "@/components/places/MapEmbed";
import { EYEBROW_HEADING, SNAP_ITEM, SNAP_ROW } from "@/components/places/layout";
import { branchName, directionsUrl } from "@/components/places/place-format";
import { CoachCard } from "@/components/shared/CoachCard";
import { CheckIcon } from "@/components/ui/Icons";
import { ArrowLink, Card, Container, SectionHeader } from "@/components/ui/Primitives";
import { getClassSessions, getPlans } from "@/lib/content";
import { formatPhone } from "@/lib/format";
import { istClock, locationHoursLine, openStatus, parseWeekHours } from "@/lib/hours";
import { formatAddress, mailtoLink, telLink, whatsappLink } from "@/lib/location-format";
import { groupPlans } from "@/lib/plans";
import { dayLabel, occurrences, publicSessions } from "@/lib/schedule";
import { SITE_NAME, siteUrl } from "@/lib/site";
import { getExtrasFor } from "@/lib/site-content";
import { getLocations } from "@/lib/site-settings";
import type { SiteLocation } from "@/lib/supabase/types";
import { getTrainers } from "@/lib/trainers";

/**
 * Branch page — one template for every active gym (/vasant-kunj, /gurgaon …),
 * from the client's Branch board (02). The slug comes from site_settings, so a
 * new gym gets its page with no code change; an unknown or inactive slug 404s.
 *
 * NO loading.tsx in this folder. This route matches EVERY single-segment URL,
 * and a loading boundary streams the response, committing HTTP 200 before
 * notFound() runs — /anything-mistyped would become a soft 200 (see commit
 * 45399de for the same bug at the group root).
 */

type Props = { params: Promise<{ branch: string }> };

export const revalidate = 900;

async function findLocation(slug: string): Promise<SiteLocation | undefined> {
  return (await getLocations()).find((l) => l.slug === slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { branch } = await params;
  const location = await findLocation(branch);
  if (!location) return {};

  // Board: "Crunch Fitness Vasant Kunj – Gym in New Delhi". The layout's
  // template would append " — Crunch Fitness" again, hence `absolute`.
  const title = `${SITE_NAME} ${branchName(location)} – Gym in ${location.city}`;
  const hours = locationHoursLine(location);
  const description = [
    `${location.name}: ${formatAddress(location)}.`,
    hours ? `Open ${hours}.` : "",
    "Free weights, strength machines, coached group classes. Book a free trial.",
  ]
    .filter(Boolean)
    .join(" ");

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${location.slug}` },
    openGraph: {
      title,
      description,
      url: `/${location.slug}`,
      ...(location.hero_image_url ? { images: [{ url: location.hero_image_url }] } : {}),
    },
  };
}

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
] as const;

/**
 * The next seven days as chips, each with its sessions and their "when"
 * labels. Built here, on the server, in IST, so the client never recomputes a
 * date and hydration cannot disagree.
 */
function buildWeek(sessions: Parameters<typeof occurrences>[0], now: Date): BranchDay[] {
  const occ = occurrences(publicSessions(sessions), { days: 7, now });
  const today = istClock(now).day;

  return Array.from({ length: 7 }, (_, offset) => {
    const istDate = new Date(now.getTime() + 330 * 60_000 + offset * 86_400_000);
    const dow = (today + offset) % 7;
    const dateNum = istDate.getUTCDate();
    const items = occ
      .filter((o) => o.dayOffset === offset)
      .map((o, i) => ({
        key: `${o.session.templateKey}-${o.date}-${i}`,
        when: `${dayLabel(o)} · ${o.session.startTime.slice(0, 5)}`,
        session: o.session,
      }));
    const count = items.length;
    return {
      key: istDate.toISOString().slice(0, 10),
      label: offset === 0 ? "Today" : `${DAY_SHORT[dow]} ${dateNum}`,
      ariaLabel: `${offset === 0 ? "Today, " : ""}${DAY_LONG[dow]} ${dateNum} ${MONTHS[istDate.getUTCMonth()]}: ${
        count === 0 ? "no classes" : `${count} class${count === 1 ? "" : "es"}`
      }`,
      items,
    };
  });
}

export default async function BranchPage({ params }: Props) {
  const { branch } = await params;
  const location = await findLocation(branch);
  if (!location) notFound();

  const [extras, sessionsResult, plansResult, trainers] = await Promise.all([
    getExtrasFor(location),
    getClassSessions(location),
    getPlans(location),
    getTrainers(),
  ]);

  const now = new Date();
  const status = openStatus(parseWeekHours(location), now);
  const week = buildWeek(sessionsResult.data, now);
  const firstDay = week.find((d) => d.items.length > 0);
  const memberships = groupPlans(plansResult.data).memberships;
  const coaches = trainers.filter((t) => t.location_id === location.id);
  const amenities = extras.amenities;
  const wa = whatsappLink(location);
  const name = branchName(location);
  const pageUrl = `${siteUrl()}/${location.slug}`;
  const transit = location.transit_note?.trim();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(branchJsonLd(location, pageUrl)) }}
      />

      <BranchHero location={location} status={status} />

      {/* 2 · Hours, contact, getting here */}
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-6 pb-6 pt-14">
        <Card className="p-6">
          <h2 className={EYEBROW_HEADING}>Hours</h2>
          <HoursTable location={location} />
        </Card>

        <Card className="p-6">
          <h2 className={EYEBROW_HEADING}>Contact</h2>
          <ul className="m-0 grid list-none gap-1 p-0 text-[16px] leading-[1.9]">
            <li>
              <a href={telLink(location)} className="underline underline-offset-2">
                {formatPhone(location.phone)}
              </a>
            </li>
            {wa ? (
              <li>
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  WhatsApp {formatPhone(location.whatsapp ?? location.phone)}
                </a>
              </li>
            ) : null}
            {location.email ? (
              <li className="break-all">
                <a href={mailtoLink(location)} className="underline underline-offset-2">
                  {location.email}
                </a>
              </li>
            ) : null}
          </ul>
        </Card>

        <Card className="p-6">
          <h2 className={EYEBROW_HEADING}>Getting here</h2>
          <p className="m-0 text-[15px]">{formatAddress(location)}</p>
          {transit ? <p className="m-0 mt-2 text-[14px] text-muted">{transit}</p> : null}
          <a
            href={directionsUrl(location)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 items-center text-[13px] font-bold uppercase tracking-[.1em] text-ink underline underline-offset-4 hover:text-accent-hover"
          >
            Get directions <span aria-hidden="true">&nbsp;→</span>
          </a>
        </Card>
      </Container>

      {/* 3 · Amenities — admin list; hidden until filled */}
      {amenities.length > 0 ? (
        <Container as="section" className="pb-6 pt-12">
          <SectionHeader eyebrow="On the floor" title="What's at this gym" />
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(260px,100%),1fr))] gap-3 p-0">
            {amenities.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 rounded-[12px] border border-line px-4 py-3.5 font-semibold"
              >
                <CheckIcon className="shrink-0 text-accent-text" />
                {item}
              </li>
            ))}
          </ul>
        </Container>
      ) : null}

      {/* 4 · Classes this week — hidden when the gym has none coming up */}
      {firstDay ? (
        <Container as="section" className="pb-6 pt-16">
          <SectionHeader
            eyebrow="This week"
            title={`Classes at ${name}`}
            aside={<ArrowLink href="/timetable">Full timetable</ArrowLink>}
          />
          <BranchWeek days={week} initialKey={firstDay.key} slug={location.slug} />
        </Container>
      ) : null}

      {/* 5 · Plans */}
      {memberships.length > 0 ? (
        <Container as="section" className="pb-6 pt-16">
          <SectionHeader
            eyebrow="Memberships"
            title="Plans at this gym"
            aside={<ArrowLink href="/memberships">Compare plans</ArrowLink>}
          />
          <BranchPlans plans={memberships} slug={location.slug} />
        </Container>
      ) : null}

      {/* 6 · Map */}
      <Container as="section" className="pt-16">
        <h2 className={EYEBROW_HEADING}>Find us</h2>
        <MapEmbed
          location={location}
          className="aspect-[4/3] rounded-[14px] border border-line sm:aspect-[21/9]"
        />
      </Container>

      {/* 7 · Coaches at this gym — hidden when none are published */}
      {coaches.length > 0 ? (
        <Container as="section" className="pt-16">
          <SectionHeader eyebrow="Coaches here" title="Coaches on the floor" />
          <div className={`${SNAP_ROW} sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-6`}>
            {coaches.map((coach) => (
              <div key={coach.id} className={SNAP_ITEM}>
                <CoachCard coach={coach} className="h-full" />
              </div>
            ))}
          </div>
        </Container>
      ) : null}

      <div aria-hidden="true" className="pb-[72px]" />
    </>
  );
}
