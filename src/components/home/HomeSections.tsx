import Link from "next/link";
import type { ReactNode } from "react";

import { CoachCard } from "@/components/shared/CoachCard";
import { SessionCard } from "@/components/shared/SessionCard";
import { ProductCard } from "@/components/shop/ProductCard";
import { CoverImage } from "@/components/ui/CoverImage";
import {
  ArrowLink,
  Badge,
  Card,
  Container,
  Eyebrow,
  Heading,
  Section,
  SectionHeader,
} from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import type { MgdClassSession, MgdProduct } from "@/lib/mgd/types";
import type { SiteLocation } from "@/lib/supabase/types";
import type { Trainer } from "@/lib/trainers";

import { CallbackForm } from "./CallbackForm";
import { HomeMemberships, type MembershipCardView } from "./HomeMemberships";
import { MakeMyGymButton } from "./MakeMyGymButton";

/**
 * The Home page sections below the hero, in board order (Home board §2–§10).
 * Server components: data and every "now"-dependent string arrive as props
 * from the page. Each section that has nothing real to show is not rendered
 * by the page at all. §5 "How busy is it?" is deliberately absent — there is
 * no attendance-by-hour source (spec decision).
 */

/** A white section with the board's rhythm: 72px above, 24px below. */
function Band({
  labelledBy,
  className,
  children,
}: {
  labelledBy: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={labelledBy} className={cn("pb-4 pt-12 sm:pb-6 sm:pt-[72px]", className)}>
      <Container>{children}</Container>
    </section>
  );
}

/**
 * Card row: a sideways scroll-snap rail on phones that shows part of the next
 * card (Mobile board note 2), a grid from `sm` up. The negative margin bleeds
 * the rail to the screen edge inside the 20px phone gutter only.
 */
const RAIL =
  "no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 " +
  "sm:mx-0 sm:grid sm:snap-none sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0";
const RAIL_ITEM = "w-[68%] min-w-[230px] max-w-[300px] shrink-0 snap-start sm:w-auto sm:min-w-0 sm:max-w-none";

// ---------------------------------------------------------------------------
// §2 What brings you in?
// ---------------------------------------------------------------------------

const DOORS = [
  {
    href: "/memberships",
    title: "I want to get stronger",
    // Not the board's "2 free PT sessions": that is not a GymDesk inclusion.
    sub: "Strength floor + personal training",
  },
  { href: "/classes", title: "I want to have fun", sub: "Dance, Zumba and HIIT classes" },
  {
    href: "/free-trial",
    title: "I’m new and a bit nervous",
    sub: "Free trial with a coach by your side",
    ink: true,
  },
  {
    href: "/personal-training",
    title: "I want a coach on my case",
    sub: "Personal training from day one",
  },
] as const;

export function HomeDoors() {
  return (
    <Section band="cream" aria-labelledby="home-doors-title">
      <Container className="py-12 sm:py-16">
        <SectionHeader
          id="home-doors-title"
          eyebrow="Start here"
          title="What brings you in?"
          aside="Pick one. We will point you the right way."
        />
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:gap-5 lg:grid-cols-4">
          {DOORS.map((door) => {
            const ink = "ink" in door && door.ink;
            return (
              <li key={door.href} className="flex">
                <Link
                  href={door.href}
                  data-door={door.href.slice(1)}
                  className={cn(
                    "flex w-full flex-col rounded-card p-4 no-underline transition-transform duration-200 hover:-translate-y-0.5 sm:p-[22px]",
                    ink
                      ? "border border-ink bg-ink text-white hover:text-white"
                      : "border border-card-line bg-white text-ink hover:border-ink hover:text-ink",
                  )}
                >
                  <h3 className="m-0 font-display text-[20px] font-bold uppercase leading-[1.02] tracking-[.01em] sm:text-[24px]">
                    {door.title}
                  </h3>
                  <p className={cn("mb-4 mt-2 text-[14px]", ink ? "text-ink-text" : "text-muted")}>
                    {door.sub}
                  </p>
                  <span
                    className={cn(
                      "mt-auto text-[13px] font-bold uppercase tracking-[.1em]",
                      ink ? "text-accent-on-ink" : "text-accent-text",
                    )}
                  >
                    Show me <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </Section>
  );
}

// ---------------------------------------------------------------------------
// §3 Pick your home floor
// ---------------------------------------------------------------------------

export interface GymCardView {
  location: SiteLocation;
  selected: boolean;
  /** "Open till 23:00" / "Opens 05:30 tomorrow", or null when unknown. */
  hours: string | null;
  /** "2 classes today", or null when none. */
  classesToday: string | null;
}

export function HomeGymPicker({ eyebrow, gyms }: { eyebrow: string; gyms: GymCardView[] }) {
  return (
    <Band labelledBy="home-gyms-title">
      <SectionHeader
        id="home-gyms-title"
        eyebrow={eyebrow}
        title="Pick your home floor"
        aside={
          <span className="block max-w-[380px]">
            Your pick sticks: classes, timetable, shop stock and contact details follow it.
          </span>
        }
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] gap-6">
        {gyms.map(({ location: gym, selected, hours, classesToday }) => {
          const address = [gym.address_line1, gym.address_line2].filter(Boolean).join(", ");
          const transit = gym.transit_note?.trim();
          return (
            <article
              key={gym.slug}
              className={cn(
                "overflow-hidden rounded-card bg-white",
                selected
                  ? "border-2 border-ink shadow-[6px_6px_0_#ff3d14]"
                  : "border border-card-line",
              )}
            >
              <div className="aspect-[2/1] bg-cream">
                <CoverImage
                  src={gym.card_image_url}
                  alt={gym.name}
                  placeholderLabel={`${gym.short_name} photo`}
                />
              </div>
              <div className="p-5 sm:p-[22px]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="m-0 font-display text-[28px] font-bold uppercase leading-[1.02] tracking-[.01em]">
                    {gym.short_name}
                  </h3>
                  {selected ? (
                    <Badge tone="dark">Your gym</Badge>
                  ) : (
                    <MakeMyGymButton slug={gym.slug} name={gym.short_name} />
                  )}
                </div>
                <p className="mb-3 mt-2 text-[15px] text-muted">
                  {address}
                  {transit ? ` · ${transit}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] font-semibold">
                  {hours ? <span>{hours}</span> : null}
                  {classesToday ? <span>{hours ? "· " : ""}{classesToday}</span> : null}
                  <Link
                    href={`/${gym.slug}`}
                    className="ml-auto inline-flex min-h-11 items-center text-ink underline underline-offset-4 hover:text-accent-hover"
                  >
                    Take a look<span className="sr-only"> at {gym.short_name}</span>
                    <span aria-hidden="true">&nbsp;→</span>
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </Band>
  );
}

// ---------------------------------------------------------------------------
// §4 Coming up
// ---------------------------------------------------------------------------

export interface SessionView {
  key: string;
  session: MgdClassSession;
  /** "Tomorrow · 08:00" */
  when: string;
  /** "Tomorrow 08:00" */
  whenCompact: string;
}

export function HomeComingUp({ gymName, sessions }: { gymName: string; sessions: SessionView[] }) {
  return (
    <Band labelledBy="home-classes-title">
      <SectionHeader
        id="home-classes-title"
        eyebrow="Group classes"
        title={`Coming up at ${gymName}`}
        aside={<ArrowLink href="/timetable">Full timetable</ArrowLink>}
      />
      <ul className="m-0 hidden list-none gap-5 p-0 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        {sessions.map((s) => (
          <li key={s.key} className="flex">
            <SessionCard session={s.session} when={s.when} className="w-full" />
          </li>
        ))}
      </ul>
      {/* Wrapper carries `sm:hidden`: on the rail itself it would fight `sm:grid`. */}
      <div className="sm:hidden">
        <ul className={RAIL}>
          {sessions.map((s) => (
            <li key={s.key} className={cn("flex", RAIL_ITEM)}>
              <SessionCard session={s.session} when={s.whenCompact} compact className="w-full" />
            </li>
          ))}
        </ul>
      </div>
    </Band>
  );
}

// ---------------------------------------------------------------------------
// §6 Memberships
// ---------------------------------------------------------------------------

export function HomeMembershipsSection({
  cards,
  passes,
}: {
  cards: MembershipCardView[];
  passes: string | null;
}) {
  return (
    <Band labelledBy="home-plans-title">
      <SectionHeader
        id="home-plans-title"
        eyebrow="Memberships"
        title="Pay once. Train daily."
        aside={
          // ArrowLink never wraps; this one is long enough to need to on a phone.
          <Link
            href="/memberships#quiz"
            className="text-[13px] font-bold uppercase tracking-[.1em] text-ink underline underline-offset-4 hover:text-accent-hover"
          >
            Not sure? Take the 30-second quiz <span aria-hidden="true">→</span>
          </Link>
        }
      />
      <HomeMemberships cards={cards} passes={passes} />
    </Band>
  );
}

// ---------------------------------------------------------------------------
// §7 Coaches
// ---------------------------------------------------------------------------

export function HomeCoaches({ coaches, gymName }: { coaches: Trainer[]; gymName: string }) {
  return (
    <Band labelledBy="home-coaches-title">
      <SectionHeader
        id="home-coaches-title"
        eyebrow="The crew"
        title="Coaches who know your name"
        aside={<ArrowLink href="/about#coaches">Meet everyone</ArrowLink>}
      />
      <ul className={cn("sm:grid-cols-2 lg:grid-cols-4", RAIL)}>
        {coaches.map((coach) => (
          <li key={coach.id} className={cn("flex", RAIL_ITEM)}>
            <CoachCard coach={coach} gymName={gymName} className="w-full" />
          </li>
        ))}
      </ul>
    </Band>
  );
}

// ---------------------------------------------------------------------------
// §8 Testimonials
// ---------------------------------------------------------------------------

export interface TestimonialView {
  id: string;
  quote: string;
  name: string;
  /** "Member since 2021 · <gym>", "<gym>", or null. */
  meta: string | null;
}

export interface RatingView {
  rating: string;
  count: number | null;
  gymName: string;
  url: string | null;
}

export function HomeTestimonials({
  quotes,
  rating,
}: {
  quotes: TestimonialView[];
  rating: RatingView | null;
}) {
  const badge = rating ? <RatingBadge {...rating} /> : null;
  return (
    <Band labelledBy="home-reviews-title">
      <SectionHeader
        id="home-reviews-title"
        eyebrow="Real people, real floors"
        title="Why members stay"
        aside={badge}
      />
      <ul className="m-0 grid list-none gap-5 p-0 md:grid-cols-3">
        {quotes.map((q, i) => (
          <li key={q.id} className="flex">
            <figure
              className={cn(
                "m-0 w-full rounded-card border border-card-line p-6",
                i === 1 ? "bg-cream" : "bg-white",
              )}
            >
              <div aria-hidden="true" className="font-display text-[56px] font-bold leading-[.6] text-accent">
                &ldquo;
              </div>
              <blockquote className="mb-4 mt-2 text-[17px] font-semibold leading-[1.45]">
                {q.quote}
              </blockquote>
              <figcaption className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-cream-line font-display text-[16px] font-bold uppercase"
                >
                  {q.name.charAt(0)}
                </span>
                <span className="text-[13px]">
                  <strong>{q.name}</strong>
                  {q.meta ? (
                    <>
                      <br />
                      <span className="text-muted">{q.meta}</span>
                    </>
                  ) : null}
                </span>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Band>
  );
}

function RatingBadge({ rating, count, gymName, url }: RatingView) {
  const body = (
    <>
      <span className="font-display text-[34px] font-bold leading-none text-ink">{rating}</span>
      <span className="text-[13px] text-ink">
        <span aria-hidden="true" className="text-[16px] tracking-[2px] text-accent-text">
          ★★★★★
        </span>
        <span className="sr-only">Rated {rating} out of 5 on Google. </span>
        <br />
        {count ? `${count.toLocaleString("en-IN")} reviews · ` : ""}
        {gymName}
      </span>
    </>
  );
  const cls =
    "flex items-center gap-3 rounded-card border-2 border-ink bg-white px-[18px] py-3 shadow-[4px_4px_0_#fb8e49] no-underline";
  return url ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cn(cls, "hover:text-ink")}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

// ---------------------------------------------------------------------------
// §9 Shop teaser
// ---------------------------------------------------------------------------

export function HomeShop({ products }: { products: MgdProduct[] }) {
  return (
    <Band labelledBy="home-shop-title">
      <SectionHeader
        id="home-shop-title"
        eyebrow="The counter, online"
        title="Fuel up"
        aside={<ArrowLink href="/shop">Shop all</ArrowLink>}
      />
      <ul className={cn("sm:grid-cols-2 lg:grid-cols-4", RAIL)}>
        {products.map((product) => (
          <li key={product.id} className={cn("flex [&>article]:w-full", RAIL_ITEM)}>
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
    </Band>
  );
}

// ---------------------------------------------------------------------------
// §10 Call-back form
// ---------------------------------------------------------------------------

export function HomeCallback() {
  return (
    <Section band="cream" aria-labelledby="home-callback-title" className="mt-12 sm:mt-[48px]">
      <Container className="grid gap-8 py-12 sm:gap-12 sm:py-[72px] lg:grid-cols-2">
        <div>
          <Eyebrow>Questions first?</Eyebrow>
          <Heading id="home-callback-title" style={{ fontSize: "clamp(36px, 5vw, 52px)" }}>
            We will call you back.
          </Heading>
          <p className="mt-3 max-w-[420px] text-[16px] text-muted">
            Tell us what you are after and when you would like to start. Someone
            from your gym calls within a working day. No hard sell, promise.
          </p>
        </div>
        <Card hard className="p-5 sm:p-7">
          <CallbackForm />
        </Card>
      </Container>
    </Section>
  );
}
