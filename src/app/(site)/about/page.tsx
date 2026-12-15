import type { Metadata } from "next";
import Link from "next/link";

import { AboutCoaches } from "@/components/about/AboutCoaches";
import { anyGym, countWord, placeTitle } from "@/components/places/place-format";
import { ButtonLink } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import {
  Breadcrumbs,
  Container,
  Eyebrow,
  Heading,
  Section,
  SectionHeader,
} from "@/components/ui/Primitives";
import { locationHoursLine } from "@/lib/hours";
import { getLocations } from "@/lib/site-settings";
import { getSiteImages, getTrainers } from "@/lib/trainers";

/** About — the client's About board (12). Copy from the board. */

export const metadata: Metadata = {
  title: "About",
  description:
    "Two owner-run gyms where the person on the floor matters more than the equipment on it. Coaching first, honest pricing, and a lane for everyone.",
  alternates: { canonical: "/about" },
};

export const revalidate = 3600;

const PRINCIPLES = [
  {
    title: "Coaching first",
    body: "Form checks are free and unlimited, at every membership level.",
  },
  {
    title: "Honest pricing",
    body: "One price list, GST invoice on every payment, no joining fee.",
  },
  {
    title: "Everyone gets a lane",
    body: "Beginners are not sent to the corner. Serious lifters are not slowed down.",
  },
] as const;

export default async function AboutPage() {
  const [locations, trainers, images] = await Promise.all([
    getLocations(),
    getTrainers(),
    getSiteImages(),
  ]);
  const hero = images.about_hero;
  const first = locations[0];
  const n = locations.length;

  return (
    <>
      <Container className="pt-6">
        <Breadcrumbs items={[{ label: "About" }]} />
      </Container>

      {/* 1 · Hero */}
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] items-center gap-12 pb-14 pt-10">
        <div>
          <Eyebrow>About us</Eyebrow>
          <Heading as="h1" size="page">
            A neighbourhood gym that grew up
          </Heading>
          <p className="m-0 mt-[18px] max-w-[520px] text-[17px] leading-[1.55] text-muted">
            {first && n > 1 ? (
              <>
                Crunch Fitness started with one floor in {first.city} and grew into{" "}
                {countWord(n).toLowerCase()} gyms. Same principle throughout:
              </>
            ) : (
              <>Same principle since day one:</>
            )}{" "}
            the person on the floor matters more than the equipment on it.
          </p>
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-[14px]">
          <CoverImage
            src={hero?.url}
            alt={hero?.alt?.trim() || "Inside a Crunch Fitness gym"}
            placeholderLabel="Gym photo coming soon"
            eager
          />
        </div>
      </Container>

      {/* 2 · Story + principles, on the ink band */}
      <Section band="ink">
        <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-12 py-16">
          <div>
            <Eyebrow onInk>Our story</Eyebrow>
            <Heading style={{ fontSize: "clamp(32px, 4.4vw, 48px)" }}>
              Built by people who train here
            </Heading>
            <p className="m-0 mt-[18px] text-[16px] text-ink-text">
              Both gyms are owner-run. The people who decide which rack to buy are the same people
              using it at 6 AM. That is why the plates are calibrated, the cables get serviced
              monthly, and nobody is paid a commission to sell you a package you did not ask for.
            </p>
            <p className="m-0 mt-4 text-[16px] text-ink-text">
              We train students, shift workers, parents, competing lifters and people walking into
              a gym for the first time in their lives. The programme changes. The standard does
              not.
            </p>
          </div>
          <ol className="m-0 grid list-none content-center gap-7 p-0">
            {PRINCIPLES.map((p, i) => (
              <li key={p.title} className="flex items-start gap-5">
                <span
                  aria-hidden="true"
                  className="font-display text-[48px] font-bold leading-none text-accent"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <Heading as="h3" size="card" style={{ fontSize: 24 }}>
                    {p.title}
                  </Heading>
                  <p className="m-0 mt-1.5 text-ink-text">{p.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      {/* 3 · Coaches (Home links to /about#coaches) */}
      {trainers.length > 0 ? (
        <Container as="section" id="coaches" className="scroll-mt-6 pb-6 pt-16">
          <AboutCoaches
            trainers={trainers}
            gyms={locations.map((l) => ({ id: l.id, short_name: l.short_name }))}
          />
        </Container>
      ) : null}

      {/* 4 · The gyms */}
      {n > 0 ? (
        <Container as="section" className="pb-6 pt-16">
          <SectionHeader
            eyebrow="Our gyms"
            title={n > 1 ? `${countWord(n)} floors, one standard` : "Our floor"}
          />
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-6 p-0">
            {locations.map((l) => {
              const hours = locationHoursLine(l);
              return (
                <li key={l.slug}>
                  <Link
                    href={`/${l.slug}`}
                    className="group block h-full overflow-hidden rounded-card border border-card-line bg-white text-ink transition-colors duration-150 hover:border-ink hover:text-ink"
                  >
                    <div className="aspect-[2/1] overflow-hidden">
                      <CoverImage
                        src={l.card_image_url}
                        alt={l.name}
                        placeholderLabel={`${l.short_name} photo coming soon`}
                      />
                    </div>
                    <div className="p-5">
                      <Heading as="h3" size="card" style={{ fontSize: 24 }}>
                        {placeTitle(l)}
                      </Heading>
                      {hours ? <p className="m-0 mt-1.5 text-muted">{hours}</p> : null}
                      <span className="mt-3 inline-block text-[13px] font-bold uppercase tracking-[.1em] underline underline-offset-4 group-hover:text-accent-hover">
                        Take a look <span aria-hidden="true">→</span>
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      ) : null}

      {/* 5 · Free-trial band */}
      <Section band="accent" className="mt-16">
        <Container className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 py-12">
          <div className="min-w-0 flex-[1_1_520px]">
            <Heading style={{ fontSize: "clamp(30px, 4.4vw, 48px)" }}>
              Come see the floor before you pay for it.
            </Heading>
            <p className="m-0 mt-2 text-[16px]">
              One free trial per person, at {anyGym(n)}. No card needed.
            </p>
          </div>
          <ButtonLink href="/free-trial" variant="ink" size="lg">
            Book free trial
          </ButtonLink>
        </Container>
      </Section>
    </>
  );
}
