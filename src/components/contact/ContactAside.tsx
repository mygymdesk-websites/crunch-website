"use client";

import type { ReactNode } from "react";

import { HoursTable } from "@/components/places/HoursTable";
import { EYEBROW_HEADING } from "@/components/places/layout";
import { anyGym } from "@/components/places/place-format";
import { useLocation } from "@/components/providers/LocationProvider";
import { ButtonLink } from "@/components/ui/Button";
import { PhoneIcon } from "@/components/ui/Icons";
import { Heading } from "@/components/ui/Primitives";
import { formatPhone } from "@/lib/format";
import { locationHoursLine } from "@/lib/hours";
import { mailtoLink, telLink, whatsappLink } from "@/lib/location-format";

/**
 * The rail beside the form (Contact board, notes 2–3): quick contact for the
 * selected gym, the free-trial nudge, and that gym's opening hours. All of it
 * follows the header pill. The one-line hours are BUILT from the per-day rows,
 * so the quick-contact line and the table below can no longer disagree (the
 * live card said "Mon–Sun" while the table said Sunday closes at 17:00).
 */
export function ContactAside() {
  const { location, locations } = useLocation();
  const wa = whatsappLink(location);
  const hoursLine = locationHoursLine(location);

  return (
    <div className="grid gap-[18px]">
      <section>
        <h2 className={EYEBROW_HEADING}>Quick contact · {location.short_name}</h2>
        <ul className="m-0 grid list-none gap-2.5 p-0">
          {wa ? (
            <QuickRow
              href={wa}
              external
              mark="WA"
              title="WhatsApp us"
              detail={formatPhone(location.whatsapp ?? location.phone)}
            />
          ) : null}
          <QuickRow
            href={telLink(location)}
            mark={<PhoneIcon size={18} />}
            title="Call the desk"
            detail={
              <>
                {formatPhone(location.phone)}
                {hoursLine ? (
                  <>
                    <br />
                    {hoursLine}
                  </>
                ) : null}
              </>
            }
          />
          {location.email ? (
            <QuickRow href={mailtoLink(location)} mark="@" title="Email" detail={location.email} />
          ) : null}
        </ul>
      </section>

      <div className="rounded-card border border-accent bg-white p-[22px]">
        <Heading as="h2" size="card">
          Rather just try it?
        </Heading>
        <p className="m-0 mb-3.5 mt-1.5 text-[15px] text-muted">
          One free session per person, at {anyGym(locations.length)}. No card needed.
        </p>
        <ButtonLink href={`/free-trial?gym=${encodeURIComponent(location.slug)}`} block>
          Book free trial
        </ButtonLink>
      </div>

      <section className="rounded-card border border-card-line bg-white p-[22px]">
        <h2 className={EYEBROW_HEADING}>Opening hours · {location.short_name}</h2>
        <HoursTable location={location} />
      </section>
    </div>
  );
}

function QuickRow({
  href,
  mark,
  title,
  detail,
  external = false,
}: {
  href: string;
  mark: ReactNode;
  title: string;
  detail: ReactNode;
  external?: boolean;
}) {
  return (
    <li>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="flex items-center gap-3 rounded-card border border-card-line bg-white px-[18px] py-4 text-ink transition-colors duration-150 hover:border-ink hover:text-ink"
      >
        <span
          aria-hidden="true"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent-soft font-display text-[14px] font-bold text-accent-text"
        >
          {mark}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block text-[15px]">{title}</strong>
          <span className="block break-words text-[13px] text-muted">{detail}</span>
        </span>
        <span aria-hidden="true" className="shrink-0">
          →
        </span>
      </a>
    </li>
  );
}
