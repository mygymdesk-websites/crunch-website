import Link from "next/link";

import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { Eyebrow, GhostText, StripeBand } from "@/components/ui/Primitives";
import { formatPhone } from "@/lib/format";
import { locationHoursLine } from "@/lib/hours";
import { addressLines, telLink, whatsappLink } from "@/lib/location-format";
import { COMPANY_LINKS, LEGAL, POLICY_LINKS, TAGLINE } from "@/lib/site";
import type { LocationSocials, SiteLocation } from "@/lib/supabase/types";

/**
 * The V2 footer: the stripe, the ink "Come say hi." band, then one column per
 * gym (generated from `site_settings` — a third gym is a third column), the
 * Company and Policies lists, and the legal line with the SELECTED gym's
 * GSTIN (GST registration is state-wise).
 *
 * Hours are built from the per-day rows so the footer cannot disagree with
 * the contact page (client fix list: Sunday hours were missing here).
 */
export function Footer({
  locations,
  currentLocation,
}: {
  locations: SiteLocation[];
  currentLocation?: SiteLocation;
}) {
  const brand = locations.find((l) => l.is_default) ?? locations[0];
  const selected = currentLocation ?? brand;
  const gstin = selected?.gstin?.trim();
  const wa = selected ? whatsappLink(selected) : null;

  return (
    <>
      <StripeBand />
      <section className="relative overflow-hidden bg-ink text-white" aria-label="Book a free trial">
        <GhostText onInk className="left-[-20px] top-2.5 text-[clamp(80px,12vw,160px)]">
          Train Transform Thrive
        </GhostText>
        <div className="relative mx-auto flex w-full max-w-content flex-wrap items-center justify-between gap-6 px-5 py-14 sm:px-8">
          <div>
            <div className="font-display text-[clamp(36px,5vw,48px)] font-bold uppercase leading-none">
              Come say hi.
            </div>
            <p className="m-0 mt-2 text-[16px] text-ink-text">
              First session&apos;s on us. Bring shoes, we&apos;ll bring the coach.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/free-trial">Book free trial</ButtonLink>
            {wa ? (
              <ButtonAnchor href={wa} target="_blank" rel="noreferrer noopener" variant="onInk">
                WhatsApp us
              </ButtonAnchor>
            ) : null}
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-line bg-ink text-ink-text">
        <div className="mx-auto grid w-full max-w-content grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-8 px-5 pb-10 pt-14 sm:px-8">
          <div>
            <div className="font-display text-[28px] font-bold uppercase leading-none text-white">
              Crunch<span className="text-accent">.</span>
            </div>
            <p className="m-0 mt-3 text-[13px]">
              {TAGLINE}
              <br />
              An independent Indian gym chain.
            </p>
            <SocialRow socials={brand?.socials} />
          </div>

          {locations.map((location) => (
            <div key={location.slug} className="text-[13px]">
              <Eyebrow onInk>
                <Link href={`/${location.slug}`} className="text-accent-on-ink hover:text-white">
                  {location.short_name}
                </Link>
              </Eyebrow>
              <address className="not-italic leading-[1.6]">
                {addressLines(location).map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
                <a href={telLink(location)} className="block text-ink-text hover:text-white">
                  {formatPhone(location.phone)}
                </a>
                <a href={`mailto:${location.email}`} className="block text-ink-text hover:text-white">
                  {location.email}
                </a>
                <span className="block">{locationHoursLine(location)}</span>
              </address>
            </div>
          ))}

          <div className="flex gap-10 text-[13px]">
            <div>
              <Eyebrow onInk>Company</Eyebrow>
              {COMPANY_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="block py-0.5 text-ink-text underline underline-offset-2 hover:text-white">
                  {link.label}
                </Link>
              ))}
            </div>
            <div>
              <Eyebrow onInk>Policies</Eyebrow>
              {POLICY_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="block py-0.5 text-ink-text underline underline-offset-2 hover:text-white">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-content px-5 sm:px-8">
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-ink-line pb-6 pt-[18px] text-[12px] text-ink-muted">
            <span>
              © {new Date().getFullYear()} Crunch Fitness
              {gstin ? ` · GSTIN ${gstin}` : ""}
            </span>
            <span>{LEGAL.paymentsLine}</span>
          </div>
          <p className="m-0 pb-24 text-[11px] text-ink-muted sm:pb-8">{LEGAL.disclaimer}</p>
        </div>
      </footer>
    </>
  );
}

/** IG / FB / WA chips. A channel with no URL is an inert mark, never `href="#"`. */
function SocialRow({ socials }: { socials?: LocationSocials }) {
  const channels = [
    { key: "ig", label: "IG", href: socials?.instagram, title: "Instagram" },
    { key: "fb", label: "FB", href: socials?.facebook, title: "Facebook" },
    { key: "wa", label: "WA", href: socials?.whatsapp, title: "WhatsApp" },
  ];
  const shell =
    "inline-flex min-h-9 items-center rounded-pill border border-[#444] px-3 text-[12px] font-semibold uppercase tracking-[.08em]";
  return (
    <div className="mt-4 flex gap-2">
      {channels.map((c) =>
        c.href ? (
          <a
            key={c.key}
            href={c.href}
            title={c.title}
            aria-label={c.title}
            target="_blank"
            rel="noreferrer noopener"
            className={`${shell} text-white underline hover:border-white hover:text-white`}
          >
            {c.label}
          </a>
        ) : (
          <span key={c.key} aria-hidden="true" className={`${shell} text-ink-muted`}>
            {c.label}
          </span>
        ),
      )}
    </div>
  );
}
