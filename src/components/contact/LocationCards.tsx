"use client";

import { useState } from "react";

import { MapEmbed } from "@/components/places/MapEmbed";
import { directionsUrl } from "@/components/places/place-format";
import { useLocation } from "@/components/providers/LocationProvider";
import { Button, ButtonAnchor } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatPhone } from "@/lib/format";
import { locationHoursLine } from "@/lib/hours";
import { formatAddress, mailtoLink, telLink } from "@/lib/location-format";

/**
 * "Two locations" (Contact board, note 4): every active gym from
 * site_settings, the selected one first and marked "Your gym". The others
 * offer "Make this my gym", which switches the gym site-wide exactly like the
 * header pill. Maps are lazy iframes; a blank embed shows the striped
 * placeholder with a Directions button.
 */
export function LocationCards() {
  const { locations, location, setLocationSlug } = useLocation();
  const [announce, setAnnounce] = useState("");
  const ordered = [location, ...locations.filter((l) => l.slug !== location.slug)];

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(400px,100%),1fr))] gap-6">
        {ordered.map((entry) => {
          const selected = entry.slug === location.slug;
          const hours = locationHoursLine(entry);
          const transit = entry.transit_note?.trim();
          return (
            <article
              key={entry.slug}
              aria-label={entry.name}
              className={cn(
                "overflow-hidden rounded-card bg-white",
                selected ? "border-2 border-accent" : "border border-card-line",
              )}
            >
              <MapEmbed location={entry} className="aspect-video border-b border-line">
                <span className="pointer-events-none absolute left-3 top-3">
                  {selected ? (
                    <Badge tone="dark">Your gym</Badge>
                  ) : (
                    <Badge tone="light" className="border border-line-strong">
                      Other location
                    </Badge>
                  )}
                </span>
              </MapEmbed>

              <div className="p-6">
                <h3 className="m-0 mb-2.5 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text">
                  {entry.short_name}
                </h3>
                <p className="m-0 mb-2.5">{formatAddress(entry)}</p>
                <ul className="m-0 list-none p-0 text-[15px] leading-[1.9]">
                  <li>
                    <a href={telLink(entry)} className="underline underline-offset-2">
                      {formatPhone(entry.phone)}
                    </a>
                  </li>
                  {entry.email ? (
                    <li className="break-all">
                      <a href={mailtoLink(entry)} className="underline underline-offset-2">
                        {entry.email}
                      </a>
                    </li>
                  ) : null}
                  {hours ? <li>{hours}</li> : null}
                  {transit ? <li className="text-muted">{transit}</li> : null}
                </ul>

                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <ButtonAnchor
                    href={directionsUrl(entry)}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="ink"
                  >
                    Get directions
                  </ButtonAnchor>
                  {selected ? (
                    <span className="inline-flex min-h-10 items-center rounded-pill bg-ink px-3.5 text-[12px] font-semibold uppercase tracking-[.08em] text-white">
                      Selected
                    </span>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setLocationSlug(entry.slug);
                        setAnnounce(`${entry.short_name} is now your gym.`);
                      }}
                    >
                      Make this my gym
                    </Button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
    </>
  );
}
