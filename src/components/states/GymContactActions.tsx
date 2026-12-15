import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { telLink, whatsappLink } from "@/lib/location-format";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * "Call" + "WhatsApp" for the selected gym, read from site_settings. Each
 * button only renders when the gym has a usable number, so a half-configured
 * gym never gets a dead link. With no location at all it falls back to the
 * contact page.
 */
export function GymContactActions({
  location,
  contactLink = false,
}: {
  location: SiteLocation | null | undefined;
  /** Add a "Contact" button to the contact page as well. */
  contactLink?: boolean;
}) {
  const hasPhone = Boolean(location?.phone?.replace(/\D/g, ""));
  const wa = location ? whatsappLink(location) : null;
  const gym = location?.short_name;

  if (!hasPhone && !wa) {
    return (
      <ButtonLink href="/contact" variant="ink">
        Contact us
      </ButtonLink>
    );
  }

  return (
    <>
      {hasPhone && location ? (
        <ButtonAnchor
          href={telLink(location)}
          variant="ink"
          aria-label={gym ? `Call ${gym}` : "Call the gym"}
        >
          Call
        </ButtonAnchor>
      ) : null}
      {wa ? (
        <ButtonAnchor
          href={wa}
          variant="outline"
          target="_blank"
          rel="noopener noreferrer"
          aria-label={gym ? `WhatsApp ${gym} (opens WhatsApp)` : "WhatsApp the gym (opens WhatsApp)"}
        >
          WhatsApp
        </ButtonAnchor>
      ) : null}
      {contactLink ? (
        <ButtonLink href="/contact" variant="outline">
          Contact
        </ButtonLink>
      ) : null}
    </>
  );
}
