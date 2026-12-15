import { directionsUrl, placeTitle, safeHttpUrl } from "@/components/places/place-format";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { Container, Heading, StripedPlaceholder } from "@/components/ui/Primitives";
import type { OpenStatus } from "@/lib/hours";
import { formatAddress, telLink, whatsappLink } from "@/lib/location-format";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * Branch board, note 1. The hero photo already carries the gym name and PIN,
 * so nothing is set on it: it shows uncropped at 16:9, at most 620 px tall,
 * on the ink band. Where the band is wider than the photo, a blurred copy of
 * the same photo fills the sides (the Vasant Kunj artwork is on black, the
 * Gurgaon one on white — a flat fill would suit only one of them). The info
 * card then overlaps the photo's bottom edge.
 */
export function BranchHero({
  location,
  status,
}: {
  location: SiteLocation;
  /** Computed on the server, in IST. Null when today's hours are unknown. */
  status: OpenStatus | null;
}) {
  const hero = safeHttpUrl(location.hero_image_url);
  const wa = whatsappLink(location);

  return (
    <>
      <section aria-label={`${location.name} — photo`} className="relative overflow-hidden bg-ink">
        {hero ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative backdrop */}
            <img
              src={hero}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full scale-110 object-cover opacity-85 blur-2xl"
            />
            <div className="relative mx-auto max-w-[1440px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin-uploaded artwork, shown uncropped */}
              <img
                src={hero}
                alt={`${location.name}, ${location.postal_code}`}
                fetchPriority="high"
                decoding="async"
                className="block aspect-video max-h-[620px] w-full object-contain"
              />
            </div>
          </>
        ) : (
          <div className="relative mx-auto aspect-video max-h-[620px] max-w-[1440px]">
            <StripedPlaceholder label="Gym photo coming soon" />
          </div>
        )}
      </section>

      <Container className="relative -mt-8 sm:-mt-[60px]">
        <div
          className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5 rounded-card border-2 border-ink bg-white p-5 sm:px-7 sm:py-6"
          style={{ boxShadow: "6px 6px 0 var(--accent)" }}
        >
          <div className="min-w-0 flex-[1_1_420px]">
            <p className="m-0 mb-1 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text">
              {location.name}
            </p>
            <Heading as="h1" size="section" style={{ fontSize: "clamp(30px, 4vw, 44px)" }}>
              {placeTitle(location)}
            </Heading>
            <p className="m-0 mt-1.5 text-[15px] text-muted">
              {formatAddress(location)}
              {status ? (
                <>
                  {" · "}
                  <StatusText status={status} />
                </>
              ) : null}
            </p>
          </div>

          <div className="flex w-full flex-wrap gap-2.5 sm:w-auto">
            <ButtonLink
              href={`/free-trial?gym=${encodeURIComponent(location.slug)}`}
              className="w-full sm:w-auto"
            >
              Book free trial
            </ButtonLink>
            <ButtonAnchor href={telLink(location)} variant="outline" className="flex-auto sm:flex-none">
              Call
            </ButtonAnchor>
            {wa ? (
              <ButtonAnchor
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                variant="outline"
                className="flex-auto sm:flex-none"
              >
                WhatsApp
              </ButtonAnchor>
            ) : null}
            <ButtonAnchor
              href={directionsUrl(location)}
              target="_blank"
              rel="noopener noreferrer"
              variant="outline"
              className="flex-auto sm:flex-none"
            >
              Directions
            </ButtonAnchor>
          </div>
        </div>
      </Container>
    </>
  );
}

function StatusText({ status }: { status: OpenStatus }) {
  if (status.open) {
    return <span className="font-bold text-ok">Open now · till {status.closesAt}</span>;
  }
  const when =
    status.opensDay === "today"
      ? status.opensAt
      : `${status.opensAt} ${status.opensDay === "tomorrow" ? "tomorrow" : status.opensDay}`;
  return <span className="font-bold text-ink">Closed · opens {when}</span>;
}
