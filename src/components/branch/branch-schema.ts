import { formatMinutes, parseWeekHours } from "@/lib/hours";
import { toE164 } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";
import type { SiteLocation } from "@/lib/supabase/types";

import { safeHttpUrl } from "@/components/places/place-format";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

interface HoursSpec {
  "@type": "OpeningHoursSpecification";
  dayOfWeek: string[];
  opens: string;
  closes: string;
}

/**
 * `openingHoursSpecification` from the same parsed week the open/closed status
 * uses, so search results and the page cannot disagree. Days with the same
 * span are grouped; a closed day is "00:00–00:00" (schema.org's convention);
 * days the admin's text does not cover are left out rather than guessed.
 */
export function openingHoursSpec(location: SiteLocation): HoursSpec[] {
  const week = parseWeekHours(location);
  if (!week) return [];
  const groups = new Map<string, HoursSpec>();
  for (const d of [1, 2, 3, 4, 5, 6, 0]) {
    const span = week[d];
    if (span === undefined) continue;
    const opens = span ? formatMinutes(span.open) : "00:00";
    const closes = span ? formatMinutes(span.close) : "00:00";
    const key = `${opens}-${closes}`;
    const group = groups.get(key) ?? {
      "@type": "OpeningHoursSpecification" as const,
      dayOfWeek: [],
      opens,
      closes,
    };
    group.dayOfWeek.push(DAY_NAMES[d]);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** ExerciseGym (a LocalBusiness) for one branch page. */
export function branchJsonLd(location: SiteLocation, pageUrl: string): Record<string, unknown> {
  const hasGeo =
    typeof location.latitude === "number" &&
    typeof location.longitude === "number" &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude);
  const image = safeHttpUrl(location.hero_image_url) ?? safeHttpUrl(location.card_image_url);
  const sameAs = [location.socials?.instagram, location.socials?.facebook, location.socials?.youtube]
    .map(safeHttpUrl)
    .filter((u): u is string => Boolean(u));
  const hours = openingHoursSpec(location);

  return {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    "@id": `${pageUrl}#gym`,
    name: location.name,
    url: pageUrl,
    ...(image ? { image } : {}),
    telephone: toE164(location.phone),
    ...(location.email ? { email: location.email } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: [location.address_line1, location.address_line2].filter(Boolean).join(", "),
      addressLocality: location.city,
      addressRegion: location.state,
      postalCode: location.postal_code,
      addressCountry: "IN",
    },
    ...(hasGeo
      ? {
          geo: {
            "@type": "GeoCoordinates",
            latitude: location.latitude,
            longitude: location.longitude,
          },
        }
      : {}),
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    ...(safeHttpUrl(location.map_link_url) ? { hasMap: safeHttpUrl(location.map_link_url) } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    brand: { "@type": "Brand", name: SITE_NAME },
  };
}

/** JSON for a `<script type="application/ld+json">`, with `<` escaped. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
