import type { Metadata } from "next";
import { cookies } from "next/headers";

import { Hero } from "@/components/home/Hero";
import type { MembershipCardView } from "@/components/home/HomeMemberships";
import {
  HomeCallback,
  HomeCoaches,
  HomeComingUp,
  HomeDoors,
  HomeGymPicker,
  HomeMembershipsSection,
  HomeShop,
  HomeTestimonials,
  type GymCardView,
  type SessionView,
  type TestimonialView,
} from "@/components/home/HomeSections";
import {
  classesTodayCount,
  classesTodayText,
  gymHoursText,
  gymsEyebrow,
  heroStatus,
  lowestPrice,
  membershipMeta,
  nextClass,
  passesLine,
  sessionWhen,
  upcoming,
} from "@/components/home/home-data";
import { getClassSessions, getPlans, getProducts, getPtPlans } from "@/lib/content";
import { formatINR } from "@/lib/format";
import { greeting, openStatus, parseWeekHours } from "@/lib/hours";
import { bestValueId, cardBullets, groupPlans, planLabel, popularId } from "@/lib/plans";
import { isTestItem } from "@/lib/schedule";
import { LOCATION_STORAGE_KEY, SITE_DESCRIPTION } from "@/lib/site";
import {
  getExtrasFor,
  getMemberCountLabel,
  getTestimonials,
  MIN_TESTIMONIALS,
} from "@/lib/site-content";
import { getLocations, resolveLocation } from "@/lib/site-settings";
import { getSiteImages, getTrainers } from "@/lib/trainers";

/** No title: the layout's default (brand + gym names) is the homepage title. */
export const metadata: Metadata = {
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

/**
 * Display data changes a few times a week and all MyGymDesk endpoints share
 * one hourly budget, so reads sit behind the data cache. The page itself is
 * per-request (it reads the gym cookie), which is also what keeps the
 * greeting, open status and "next class" current.
 */
export const revalidate = 900;

export default async function HomePage() {
  const now = new Date();
  const cookieStore = await cookies();
  const [locations, location] = await Promise.all([
    getLocations(),
    resolveLocation(cookieStore.get(LOCATION_STORAGE_KEY)?.value),
  ]);

  // All reads on the server: the MyGymDesk key never leaves it, and crawlers
  // get the full page. getPlans and getPtPlans share ONE cached plans
  // response; the selected gym's sessions share the header ticker's read.
  const [plans, ptPlans, products, trainers, images, testimonials, memberCount, extras, sessionsByGym] =
    await Promise.all([
      getPlans(location),
      getPtPlans(location),
      getProducts(location),
      getTrainers(),
      getSiteImages(),
      getTestimonials(),
      getMemberCountLabel(),
      getExtrasFor(location),
      Promise.all(locations.map((l) => getClassSessions(l).then((r) => r.data))),
    ]);

  const sessionsFor = (slug: string) =>
    sessionsByGym[locations.findIndex((l) => l.slug === slug)] ?? [];
  const mySessions = sessionsFor(location.slug);

  // Weekly/Fortnight passes and sauna packs come back as "custom" packages,
  // so both halves of the plans response are grouped together.
  const grouped = groupPlans([...plans.data, ...ptPlans.data]);
  const from = lowestPrice([...grouped.memberships, ...grouped.passes]);

  // §1 Hero
  const eyebrow = [greeting(now), locations.map((l) => l.short_name).join(" + ")]
    .filter(Boolean)
    .join(" · ");
  const coming = upcoming(mySessions, now, 4);

  // §3 Gym picker
  const gyms: GymCardView[] = locations.map((gym) => ({
    location: gym,
    selected: gym.slug === location.slug,
    hours: gymHoursText(gym, now),
    classesToday: classesTodayText(classesTodayCount(sessionsFor(gym.slug), now)),
  }));

  // §4 Coming up
  const sessionViews: SessionView[] = coming.map((o) => ({
    key: `${o.session.templateKey}-${o.date}`,
    session: o.session,
    when: sessionWhen(o, " · "),
    whenCompact: sessionWhen(o, " "),
  }));

  // §6 Memberships
  const bullets = cardBullets(grouped.memberships);
  const best = bestValueId(grouped.memberships);
  const popular = popularId(grouped.memberships);
  const membershipCards: MembershipCardView[] = grouped.memberships.map((plan) => ({
    plan,
    label: planLabel(plan),
    price: formatINR(plan.price),
    meta: membershipMeta(plan),
    bullets: bullets.get(plan.id) ?? [],
    popular: plan.id === popular,
    best: plan.id === best,
  }));

  // §7 Coaches at the selected gym
  const coaches = trainers.filter((t) => t.location_id === location.id).slice(0, 4);

  // §8 Testimonials (selected gym's first), hidden below the minimum.
  const gymShort = (id: string | null) => locations.find((l) => l.id === id)?.short_name ?? null;
  const quotes: TestimonialView[] =
    testimonials.length >= MIN_TESTIMONIALS
      ? [...testimonials]
          .sort(
            (a, b) =>
              Number(b.location_id === location.id) - Number(a.location_id === location.id),
          )
          .slice(0, 3)
          .map((t) => ({
            id: t.id,
            quote: t.quote,
            name: t.first_name,
            meta:
              [t.member_since ? `Member since ${t.member_since}` : null, gymShort(t.location_id)]
                .filter(Boolean)
                .join(" · ") || null,
          }))
      : [];
  const rating =
    extras.googleRating != null
      ? {
          rating: extras.googleRating.toFixed(1),
          count: extras.googleReviewCount,
          gymName: location.short_name,
          url: extras.googleReviewsUrl,
        }
      : null;

  // §9 Shop: in stock at the selected gym, test items hidden.
  const shelf = products.data.products.filter((p) => p.inStock && !isTestItem(p)).slice(0, 4);

  return (
    <>
      <Hero
        eyebrow={eyebrow}
        plansFrom={from != null ? formatINR(from) : null}
        status={heroStatus(openStatus(parseWeekHours(location), now))}
        memberCount={memberCount ? `${memberCount} members training with us` : null}
        image={images.home_hero ?? null}
        next={nextClass(coming[0])}
      />
      <HomeDoors />
      {locations.length > 1 ? (
        <HomeGymPicker eyebrow={gymsEyebrow(locations.length)} gyms={gyms} />
      ) : null}
      {sessionViews.length ? (
        <HomeComingUp gymName={location.short_name} sessions={sessionViews} />
      ) : null}
      {membershipCards.length ? (
        <HomeMembershipsSection cards={membershipCards} passes={passesLine(grouped.passes)} />
      ) : null}
      {coaches.length ? <HomeCoaches coaches={coaches} gymName={location.short_name} /> : null}
      {quotes.length ? <HomeTestimonials quotes={quotes} rating={rating} /> : null}
      {shelf.length ? <HomeShop products={shelf} /> : null}
      <HomeCallback />
    </>
  );
}
