"use client";

import { useEffect } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { Button, ButtonAnchor, ButtonLink } from "@/components/ui/Button";
import { Container, Eyebrow, Heading } from "@/components/ui/Primitives";
import { formatPhone } from "@/lib/format";
import { telLink, whatsappLink } from "@/lib/location-format";

/**
 * The site's error boundary (board 16, error state).
 *
 * Wraps every public page under the (site) layout, so the header, footer and
 * the visitor's selected gym are still there — which is what lets this offer
 * the gym's own phone and WhatsApp instead of a dead end. `retry` (stable in
 * Next 16.3) re-fetches and re-renders the segment.
 *
 * The raw message is never shown: in production a server error arrives as a
 * generic string, and a client one could carry details a visitor shouldn't
 * see. The digest is enough for staff to find it in the logs.
 */
export default function SiteError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const { location } = useLocation();

  useEffect(() => {
    console.error(error);
  }, [error]);

  const gym = location?.short_name;
  const hasPhone = Boolean(location?.phone?.replace(/\D/g, ""));
  const wa = location ? whatsappLink(location) : null;

  return (
    <Container className="pb-[clamp(64px,9vw,104px)] pt-[clamp(40px,6vw,72px)]">
      <div className="max-w-[760px]" role="alert">
        <Eyebrow>Something went wrong</Eyebrow>
        <Heading as="h1" size="page" style={{ fontSize: "clamp(40px, 5.4vw, 64px)" }}>
          That didn&rsquo;t load.
        </Heading>
        <p className="m-0 mt-3.5 max-w-[56ch] text-[17px] leading-[1.55] text-muted">
          Something went wrong on our side while loading this page. Try again in
          a moment.
          {hasPhone || wa
            ? ` If it keeps happening, call or WhatsApp ${gym ?? "the gym"} and the team will help.`
            : " If it keeps happening, get in touch and the team will help."}
        </p>

        <div className="mt-7 flex flex-wrap gap-3">
          <Button onClick={() => retry()}>Try again</Button>
          {hasPhone && location ? (
            <ButtonAnchor href={telLink(location)} variant="ink">
              Call {formatPhone(location.phone)}
            </ButtonAnchor>
          ) : null}
          {wa ? (
            <ButtonAnchor
              href={wa}
              variant="outline"
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </ButtonAnchor>
          ) : null}
          <ButtonLink href="/" variant="outline">
            Home
          </ButtonLink>
        </div>

        {error.digest ? (
          <p className="m-0 mt-8 text-[12px] text-muted">
            Reference for the desk: <code className="font-mono">{error.digest}</code>
          </p>
        ) : null}
      </div>
    </Container>
  );
}
