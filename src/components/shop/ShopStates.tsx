import type { ReactNode } from "react";

import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { Eyebrow, GhostText, Heading } from "@/components/ui/Primitives";
import { formatPhone } from "@/lib/format";
import { telLink, whatsappLink } from "@/lib/location-format";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * The shop's no-products states, in the States board's card language
 * (eyebrow, Oswald headline, one muted line, buttons). Server components.
 */
function StateCard({
  eyebrow,
  title,
  ghost,
  children,
  actions,
}: {
  eyebrow: string;
  title: string;
  ghost?: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-card border border-cream-line bg-cream px-6 py-10 sm:px-12 sm:py-14">
      {ghost ? (
        <GhostText className="right-[-24px] top-3 text-[clamp(80px,13vw,170px)]">{ghost}</GhostText>
      ) : null}
      <div className="relative max-w-[620px]">
        <Eyebrow>{eyebrow}</Eyebrow>
        <Heading as="h2" size="section">
          {title}
        </Heading>
        <p className="m-0 mt-3 text-[16px] leading-[1.6] text-muted">{children}</p>
        <div className="mt-6 flex flex-wrap gap-3">{actions}</div>
      </div>
    </div>
  );
}

/** Nothing listed (today: the only product is a test item). */
export function ShopEmptyState({ location }: { location: SiteLocation }) {
  return (
    <StateCard
      eyebrow="Coming soon"
      title="The counter opens soon."
      ghost="FUEL UP"
      actions={
        <>
          <ButtonLink href="/memberships">See memberships</ButtonLink>
          <ButtonLink href="/classes" variant="outline">
            Browse classes
          </ButtonLink>
        </>
      }
    >
      Supplements, apparel and training gear are on the shelf at the{" "}
      {location.short_name} desk. Online ordering opens here as soon as the
      stock is listed — until then, ask at the desk.
    </StateCard>
  );
}

/** The catalogue could not be read (MyGymDesk down or timed out). */
export function ShopUnavailableState({ location }: { location: SiteLocation }) {
  const wa = whatsappLink(location);
  return (
    <StateCard
      eyebrow="Shop unavailable"
      title="Live stock is taking a break."
      actions={
        <>
          <ButtonAnchor href={telLink(location)} variant="ink">
            Call {formatPhone(location.phone)}
          </ButtonAnchor>
          {wa ? (
            <ButtonAnchor href={wa} variant="outline" target="_blank" rel="noopener noreferrer">
              WhatsApp
            </ButtonAnchor>
          ) : null}
        </>
      }
    >
      We can&rsquo;t load the shop right now. Call or WhatsApp the{" "}
      {location.short_name} desk and they&rsquo;ll sort you out, or try again in
      a few minutes.
    </StateCard>
  );
}

/** The selected gym has no MyGymDesk branch UUID, so stock can't be filtered. */
export function ShopGymNotSetUpState({ location }: { location: SiteLocation }) {
  return (
    <StateCard
      eyebrow="Stock not connected"
      title="Coming soon at this gym."
      actions={
        <ButtonAnchor href={telLink(location)} variant="ink">
          Call {formatPhone(location.phone)}
        </ButtonAnchor>
      }
    >
      Online stock for {location.short_name} isn&rsquo;t connected yet. Ask at
      the desk, or switch gym from the header to shop another branch.
    </StateCard>
  );
}
