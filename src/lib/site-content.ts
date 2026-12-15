import "server-only";

import { cache } from "react";

import { getPublicSupabase } from "./supabase/server";
import { SITE_CONTENT_TAG } from "./trainers";

/**
 * V2 content Crunch types into the admin (migration 20261215090000):
 * per-gym extras, testimonials and the site-wide member count.
 *
 * Every reader is FAIL-SOFT. Before the migration is applied (or if the read
 * fails) each returns its empty value and the block it feeds hides itself —
 * exactly what the client's boards ask for when there is no data.
 */

export interface LocationExtras {
  amenities: string[];
  googleRating: number | null;
  googleReviewCount: number | null;
  googleReviewsUrl: string | null;
}

export const EMPTY_EXTRAS: LocationExtras = {
  amenities: [],
  googleRating: null,
  googleReviewCount: null,
  googleReviewsUrl: null,
};

/** Extras keyed by location id (and slug, for convenience). */
export const getLocationExtras = cache(
  async (): Promise<Record<string, LocationExtras>> => {
    const supabase = getPublicSupabase({ revalidate: 300, tags: [SITE_CONTENT_TAG] });
    if (!supabase) return {};
    const { data, error } = await supabase
      .from("site_settings_extras")
      .select("id, slug, amenities, google_rating, google_review_count, google_reviews_url");
    if (error) {
      // Expected until the V2 migration is applied: stay quiet-ish.
      console.warn("[site-content] extras unavailable:", error.message);
      return {};
    }
    const out: Record<string, LocationExtras> = {};
    for (const row of (data ?? []) as Array<{
      id: string;
      slug: string;
      amenities: string[] | null;
      google_rating: number | string | null;
      google_review_count: number | null;
      google_reviews_url: string | null;
    }>) {
      const extras: LocationExtras = {
        amenities: (row.amenities ?? []).map((a) => a.trim()).filter(Boolean),
        googleRating: row.google_rating == null ? null : Number(row.google_rating),
        googleReviewCount: row.google_review_count,
        googleReviewsUrl: row.google_reviews_url?.trim() || null,
      };
      out[row.id] = extras;
      out[row.slug] = extras;
    }
    return out;
  },
);

export async function getExtrasFor(location: { id: string; slug: string } | undefined): Promise<LocationExtras> {
  if (!location) return EMPTY_EXTRAS;
  const all = await getLocationExtras();
  return all[location.id] ?? all[location.slug] ?? EMPTY_EXTRAS;
}

export interface Testimonial {
  id: string;
  quote: string;
  first_name: string;
  member_since: number | null;
  location_id: string | null;
}

/** Published quotes. The Home block renders only when there are ≥ 3. */
export const getTestimonials = cache(async (): Promise<Testimonial[]> => {
  const supabase = getPublicSupabase({ revalidate: 300, tags: [SITE_CONTENT_TAG] });
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("testimonials_public")
    .select("id, quote, first_name, member_since, location_id")
    .order("display_order", { ascending: true });
  if (error) {
    console.warn("[site-content] testimonials unavailable:", error.message);
    return [];
  }
  return (data ?? []) as Testimonial[];
});

/** Minimum published quotes before the testimonials block shows. */
export const MIN_TESTIMONIALS = 3;

/**
 * The hero member chip: "1,200+ members training with us". Rounded DOWN to
 * the nearest 100 and shown only when switched on in the admin. Null = hide.
 */
export const getMemberCountLabel = cache(async (): Promise<string | null> => {
  const supabase = getPublicSupabase({ revalidate: 300, tags: [SITE_CONTENT_TAG] });
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("site_stats")
    .select("member_count, show_member_count")
    .maybeSingle();
  if (error || !data) return null;
  const row = data as { member_count: number | null; show_member_count: boolean };
  return memberCountLabel(row.member_count, row.show_member_count);
});

export function memberCountLabel(count: number | null, show: boolean): string | null {
  if (!show || count == null || count < 100) return null;
  const rounded = Math.floor(count / 100) * 100;
  return `${rounded.toLocaleString("en-IN")}+`;
}
