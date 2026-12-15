import { formatAddress } from "@/lib/location-format";
import { SITE_NAME } from "@/lib/site";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * Presentation helpers shared by the Branch, Contact and About pages. Pure and
 * client-safe: every value comes from the location row, never from code.
 */

/**
 * The place a gym is in, as the boards title it: neighbourhood + city
 * ("Vasant Kunj, New Delhi", "Sector-31, Gurgaon"). Falls back to the short
 * name when the address has neither part.
 */
export function placeTitle(
  location: Pick<SiteLocation, "address_line2" | "city" | "short_name">,
): string {
  const parts: string[] = [];
  for (const raw of [location.address_line2, location.city]) {
    const part = (raw ?? "").trim();
    if (part && !parts.some((p) => p.toLowerCase() === part.toLowerCase())) parts.push(part);
  }
  return parts.length ? parts.join(", ") : location.short_name;
}

/**
 * The branch half of the gym's name ("Crunch Fitness, Vasant Kunj" →
 * "Vasant Kunj"), for SEO titles and "Classes at …" headings. The short name
 * is the admin's label for the header pill and can be a city rather than the
 * branch, so it is only the fallback.
 */
export function branchName(location: Pick<SiteLocation, "name" | "short_name">): string {
  const brand = SITE_NAME.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stripped = location.name.replace(new RegExp(`^\\s*${brand}\\s*[,·:|–—-]?\\s*`, "i"), "").trim();
  return stripped || location.short_name;
}

/** An admin-entered URL, only when it is plain http(s). */
export function safeHttpUrl(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

/** The admin's directions link, else a Google Maps search for the address. */
export function directionsUrl(location: SiteLocation): string {
  return (
    safeHttpUrl(location.map_link_url) ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${location.name}, ${formatAddress(location)}`,
    )}`
  );
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** 2 → "Two". Headlines like "Two locations" follow the number of gyms. */
export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}

/** "either gym" for two, "any of our gyms" for more, "our gym" for one. */
export function anyGym(n: number): string {
  return n > 2 ? "any of our gyms" : n === 2 ? "either gym" : "our gym";
}
