import { ButtonLink } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import {
  Container,
  Eyebrow,
  GhostText,
  Heading,
  StatusPill,
  Sticker,
  StripeBand,
} from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";

import type { NextClass, OpenTone } from "./home-data";

/**
 * Home hero (Home board §1, Mobile board top).
 *
 * Every live value arrives pre-formatted from the server: the greeting and the
 * open status depend on the time in IST, the price on today's plans, the next
 * class on the schedule. Nothing here is decorative data — the V1 heart-rate
 * and "session goal" widgets are gone (client fix list).
 */
export function Hero({
  eyebrow,
  plansFrom,
  status,
  memberCount,
  image,
  next,
}: {
  /** "Hey there, early riser · <gym> + <gym>" */
  eyebrow: string;
  /** "₹500", or null to drop the "· from" part. */
  plansFrom: string | null;
  status: { tone: OpenTone; text: string } | null;
  /** "1,200+ members training with us", or null to hide the chip. */
  memberCount: string | null;
  image: { url: string | null; alt: string | null } | null;
  next: NextClass | null;
}) {
  const nextTone =
    next?.tone === "full" ? "text-danger" : next?.tone === "low" ? "text-warn" : "text-ok";

  return (
    <>
      <section className="relative overflow-hidden bg-white" aria-labelledby="home-hero-title">
        <GhostText
          className="bottom-[-12px] left-[-10px] sm:bottom-[-20px]"
          style={{ fontSize: "clamp(96px, 15.3vw, 220px)" }}
        >
          Thrive Thrive
        </GhostText>

        <Container className="relative grid items-center gap-8 pb-12 pt-7 sm:gap-12 sm:pb-20 sm:pt-14 lg:grid-cols-2">
          <div className="min-w-0">
            <Eyebrow>{eyebrow}</Eyebrow>
            <Heading as="h1" size="hero" id="home-hero-title">
              Show up.
              <br />
              Lift heavy.
              <br />
              <span className="text-accent">Repeat.</span>
            </Heading>

            {/* The Mobile board shortens the lead and folds the free-session
                promise into it (the image sticker is dropped there). */}
            <p className="mt-3.5 text-[16px] leading-[1.5] sm:hidden">
              Coaches who learn your name, classes that feel like a party.{" "}
              <strong>First session free.</strong>
            </p>
            <p className="mb-7 mt-[22px] hidden max-w-[500px] text-[19px] leading-[1.5] sm:block">
              A neighbourhood gym with coaches who learn your name, classes that
              feel like a party, and a floor that&rsquo;s always ready.{" "}
              <strong>Train. Transform. Thrive.</strong>
            </p>

            {/* On phones the sticky "Try it free / Plans" bar carries these. */}
            <div className="hidden flex-wrap gap-3 sm:flex">
              <ButtonLink href="/free-trial">Try it free</ButtonLink>
              <ButtonLink href="/memberships" variant="outline">
                {plansFrom ? `See plans · from ${plansFrom}` : "See plans"}
              </ButtonLink>
            </div>

            {/* `.sticker` is unlayered CSS and would beat a `hidden` utility,
                so visibility is toggled on a wrapper. */}
            {status ? (
              <div className="mt-3.5 sm:hidden">
                <Sticker>{status.text}</Sticker>
              </div>
            ) : null}

            {/* Phones show the status as the sticker above, so the chip row
                there holds only the member count (and hides when that is off).
                Display is toggled on wrappers: StatusPill's own inline-flex
                would fight a `hidden` class. */}
            {status || memberCount ? (
              <div
                className={cn(
                  memberCount ? "mt-4 flex" : "hidden",
                  "flex-wrap gap-3 sm:mt-8 sm:flex",
                )}
              >
                {status ? (
                  <span className="hidden sm:contents">
                    <StatusPill tone={status.tone === "open" ? "ok" : "neutral"}>
                      {status.tone === "open" ? <span aria-hidden="true">●</span> : null}
                      {status.text}
                    </StatusPill>
                  </span>
                ) : null}
                {memberCount ? <StatusPill tone="neutral">{memberCount}</StatusPill> : null}
              </div>
            ) : null}
          </div>

          <div className="relative min-w-0">
            <div
              className={cn(
                "aspect-[4/3] overflow-hidden bg-cream",
                "rounded-[140px_140px_14px_14px] sm:rounded-[240px_240px_24px_24px] sm:border-[3px] sm:border-ink",
              )}
            >
              <CoverImage
                src={image?.url}
                alt={image?.alt || "Crunch Fitness gym floor"}
                placeholderLabel="gym floor photo"
                eager
              />
            </div>

            <div className="absolute left-[-16px] top-6 hidden sm:block">
              <Sticker style={{ fontSize: 16 }}>First session free</Sticker>
            </div>

            {next ? (
              <div className="absolute bottom-7 right-[-12px] hidden max-w-[300px] rounded-card border-2 border-ink bg-white px-[18px] py-4 shadow-hard sm:block">
                <div className="text-[11px] uppercase tracking-[.12em] text-muted">Next class</div>
                <div className="text-[17px] font-bold leading-snug">{next.title}</div>
                <div className={cn("text-[13px] font-bold", nextTone)}>{next.line}</div>
              </div>
            ) : null}
          </div>
        </Container>
      </section>
      <StripeBand />
    </>
  );
}
