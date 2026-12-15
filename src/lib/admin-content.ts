import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The admin side of the V2 content (supabase/migrations/20261215090000_v2_content.sql):
 * per-gym display extras, a coach's "Ask me about" / PT level, testimonials
 * and the member count.
 *
 * Three jobs, deliberately free of `server-only` so the browser can run the
 * same checks for inline feedback that the server actions enforce:
 *
 *   1. types for the new columns (kept here, not in supabase/types.ts, while
 *      the migration is still pending);
 *   2. validation — pure functions, one source of truth for both sides;
 *   3. fail-soft readers that tell "the migration is not applied yet" apart
 *      from a real error, so the admin disables only these editors and every
 *      existing screen keeps working exactly as before.
 *
 * Readers take the caller's Supabase client rather than creating one, so they
 * run as the signed-in admin (RLS re-checks `is_admin()`), and they always
 * query the new columns ON THEIR OWN — never folded into an existing select,
 * which would break that select until the migration lands.
 */

export const V2_MIGRATION_FILE = "supabase/migrations/20261215090000_v2_content.sql";

export const MIGRATION_PENDING_NOTICE = `Database update pending — apply ${V2_MIGRATION_FILE} to enable these fields`;

export const MAX_AMENITIES = 24;
export const MAX_AMENITY_LENGTH = 60;
export const MAX_ASK_ME_ABOUT = 80;
export const MAX_PT_LEVEL = 40;
export const MIN_QUOTE = 10;
export const MAX_QUOTE = 600;
export const MAX_FIRST_NAME = 40;
export const FIRST_MEMBER_YEAR = 2000;
export const MAX_MEMBER_COUNT = 1_000_000;
export const MAX_DISPLAY_ORDER = 9_999;

/**
 * Published testimonials needed before the Home block shows. Mirrors
 * `MIN_TESTIMONIALS` in src/lib/site-content.ts, which is server-only and so
 * cannot be imported by the admin's client components; a unit test keeps the
 * two equal.
 */
export const MIN_PUBLISHED_TESTIMONIALS = 3;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** site_settings V2 columns, by their database names. */
export interface GymExtras {
  amenities: string[];
  google_rating: number | null;
  google_review_count: number | null;
  google_reviews_url: string | null;
}

export const EMPTY_GYM_EXTRAS: GymExtras = {
  amenities: [],
  google_rating: null,
  google_review_count: null,
  google_reviews_url: null,
};

/** trainers V2 columns. */
export interface TrainerExtras {
  ask_me_about: string | null;
  pt_level: string | null;
}

export interface TestimonialRow {
  id: string;
  quote: string;
  first_name: string;
  member_since: number | null;
  location_id: string | null;
  display_order: number;
  is_published: boolean;
}

/** The writable testimonial columns. */
export type TestimonialPatch = Omit<TestimonialRow, "id">;

export interface SiteStats {
  member_count: number | null;
  show_member_count: boolean;
}

/**
 * The outcome of reading V2 data. `pending` means the migration has not been
 * applied (column or table missing); `error` is anything else.
 */
export type V2Load<T> =
  | { status: "ready"; data: T }
  | { status: "pending" }
  | { status: "error"; message: string };

export type Checked<T> = { ok: true; value: T } | { ok: false; message: string };

const ok = <T>(value: T): Checked<T> => ({ ok: true, value });
const fail = (message: string): { ok: false; message: string } => ({ ok: false, message });

// ---------------------------------------------------------------------------
// "Is the migration applied?"
// ---------------------------------------------------------------------------

export interface PgErrorLike {
  code?: string | null;
  message?: string | null;
}

/**
 * True when an error means "that column or table does not exist yet".
 *
 * Observed against the live project before the migration:
 *   - selecting a missing column        → 42703 "column … does not exist"
 *   - reading a missing table or view   → PGRST205 "Could not find the table …"
 *   - writing a missing column          → PGRST204 "Could not find the '…' column …"
 * 42P01 is the same thing from an older PostgREST. Other PGRST2xx codes are
 * schema-cache misses too; the message check keeps the ambiguity errors
 * (PGRST201/203) out.
 */
export function isSchemaMissing(error: PgErrorLike | null | undefined): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  if (code === "42703" || code === "42P01") return true;
  return code.startsWith("PGRST2") && /could not find/i.test(error.message ?? "");
}

function settle<T>(error: PgErrorLike | null, build: () => T): V2Load<T> {
  if (!error) return { status: "ready", data: build() };
  if (isSchemaMissing(error)) return { status: "pending" };
  return { status: "error", message: error.message || "Unknown database error." };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/** Collapses runs of whitespace (newlines and NBSP included) and trims. */
export function tidy(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

/** A whole number from a form value. Blank is `null`; "1,266" is accepted. */
export function parseWholeNumber(
  raw: unknown,
  label: string,
  min: number,
  max: number,
): Checked<number | null> {
  const text = tidy(raw).replace(/[,\s_]/g, "");
  if (!text) return ok(null);
  if (!/^-?\d+$/.test(text)) return fail(`${label} must be a whole number.`);
  const value = Number(text);
  if (value < min) {
    return fail(min === 0 ? `${label} can't be negative.` : `${label} must be at least ${min}.`);
  }
  if (value > max) return fail(`${label} must be at most ${max.toLocaleString("en-IN")}.`);
  return ok(value);
}

/** Trimmed, de-duplicated (case-insensitively), no empties, at most 24. */
export function normaliseAmenities(items: readonly unknown[]): Checked<string[]> {
  const seen = new Set<string>();
  const list: string[] = [];
  for (const item of items) {
    const text = tidy(item);
    if (!text) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(text);
  }
  const long = list.find((a) => a.length > MAX_AMENITY_LENGTH);
  if (long) {
    return fail(
      `Keep each amenity to ${MAX_AMENITY_LENGTH} characters — “${long.slice(0, 28)}…” has ${long.length}.`,
    );
  }
  if (list.length > MAX_AMENITIES) {
    return fail(`Up to ${MAX_AMENITIES} amenities — remove ${list.length - MAX_AMENITIES}.`);
  }
  return ok(list);
}

/** 1.0–5.0 with at most one decimal, as Google shows it. Blank hides the badge. */
export function parseGoogleRating(raw: unknown): Checked<number | null> {
  const text = tidy(raw).replace(",", ".");
  if (!text) return ok(null);
  if (!/^\d+(\.\d+)?$/.test(text)) return fail("Google rating must be a number like 4.7.");
  const value = Number(text);
  if (value < 1 || value > 5) return fail("Google rating must be between 1.0 and 5.0.");
  const decimals = (text.split(".")[1] ?? "").replace(/0+$/, "");
  if (decimals.length > 1) return fail("Google rating takes one decimal place, e.g. 4.7.");
  return ok(Math.round(value * 10) / 10);
}

/** An absolute https:// link. Blank is `null`. */
export function parseHttpsUrl(raw: unknown, label: string): Checked<string | null> {
  const text = tidy(raw);
  if (!text) return ok(null);
  if (text.length > 2000) return fail(`${label} is too long.`);
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return fail(`${label} must be a full web address starting with https://.`);
  }
  if (url.protocol !== "https:") return fail(`${label} must start with https://.`);
  return ok(url.toString());
}

export function validateGymExtras(input: {
  amenities: readonly unknown[];
  rating: unknown;
  reviewCount: unknown;
  reviewsUrl: unknown;
}): Checked<GymExtras> {
  const amenities = normaliseAmenities(input.amenities);
  if (!amenities.ok) return amenities;
  const rating = parseGoogleRating(input.rating);
  if (!rating.ok) return rating;
  const count = parseWholeNumber(input.reviewCount, "Google review count", 0, 2_147_483_647);
  if (!count.ok) return count;
  const url = parseHttpsUrl(input.reviewsUrl, "Google reviews link");
  if (!url.ok) return url;
  return ok({
    amenities: amenities.value,
    google_rating: rating.value,
    google_review_count: count.value,
    google_reviews_url: url.value,
  });
}

/**
 * "Ask me about" is shown as `Ask me about: …`, so a typed-in "Ask me about"
 * prefix is dropped rather than doubled.
 */
export function validateTrainerExtras(input: {
  askMeAbout: unknown;
  ptLevel: unknown;
}): Checked<TrainerExtras> {
  const ask = tidy(input.askMeAbout).replace(/^ask me about\s*[:\-–—]?\s*/i, "");
  const level = tidy(input.ptLevel);
  if (ask.length > MAX_ASK_ME_ABOUT) {
    return fail(`“Ask me about” takes up to ${MAX_ASK_ME_ABOUT} characters (now ${ask.length}).`);
  }
  if (level.length > MAX_PT_LEVEL) {
    return fail(`PT level takes up to ${MAX_PT_LEVEL} characters (now ${level.length}).`);
  }
  return ok({ ask_me_about: ask || null, pt_level: level || null });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Drops one pair of wrapping quote marks — the site draws its own. */
function unquote(text: string): string {
  const match = /^["“„«‘']([\s\S]*)["”»’']$/.exec(text);
  return match ? match[1].trim() : text;
}

export interface TestimonialInput {
  quote: unknown;
  firstName: unknown;
  memberSince: unknown;
  locationId: unknown;
  displayOrder: unknown;
  isPublished: unknown;
}

export function validateTestimonial(
  input: TestimonialInput,
  currentYear: number,
): Checked<TestimonialPatch> {
  const quote = unquote(tidy(input.quote));
  if (quote.length < MIN_QUOTE) {
    return fail(`The quote needs at least ${MIN_QUOTE} characters.`);
  }
  if (quote.length > MAX_QUOTE) {
    return fail(`Keep the quote to ${MAX_QUOTE} characters (now ${quote.length}).`);
  }

  const firstName = tidy(input.firstName);
  if (!firstName) return fail("Enter the member's first name.");
  if (firstName.length > MAX_FIRST_NAME) {
    return fail(`First name takes up to ${MAX_FIRST_NAME} characters.`);
  }
  if (/\s/.test(firstName)) {
    return fail("First name only — the site never shows surnames (e.g. “Priya”, not “Priya Sharma”).");
  }

  const since = parseWholeNumber(input.memberSince, "Member since", FIRST_MEMBER_YEAR, currentYear);
  if (!since.ok) {
    return fail(`Member since must be a year from ${FIRST_MEMBER_YEAR} to ${currentYear}, or blank.`);
  }

  const locationId = tidy(input.locationId);
  if (!UUID.test(locationId)) return fail("Choose the member's gym.");

  const order = parseWholeNumber(input.displayOrder, "Display order", -MAX_DISPLAY_ORDER, MAX_DISPLAY_ORDER);
  if (!order.ok) return order;

  return ok({
    quote,
    first_name: firstName,
    member_since: since.value,
    location_id: locationId,
    display_order: order.value ?? 0,
    is_published: input.isPublished === true,
  });
}

export function validateSiteStats(input: { memberCount: unknown; show: unknown }): Checked<SiteStats> {
  const count = parseWholeNumber(input.memberCount, "Member count", 0, MAX_MEMBER_COUNT);
  if (!count.ok) return count;
  const show = input.show === true;
  if (show && count.value == null) {
    return fail("Enter the member count before switching it on.");
  }
  return ok({ member_count: count.value, show_member_count: show });
}

/**
 * What the homepage chip will say — rounded DOWN to the nearest 100, e.g.
 * 1,266 → "1,200+". Null when it is hidden. Mirrors `memberCountLabel` in
 * src/lib/site-content.ts (kept equal by a unit test).
 */
export function memberCountPreview(count: number | null, show: boolean): string | null {
  if (!show || count == null || count < 100) return null;
  return `${(Math.floor(count / 100) * 100).toLocaleString("en-IN")}+`;
}

// ---------------------------------------------------------------------------
// Fail-soft readers (admin, signed-in client)
// ---------------------------------------------------------------------------

const NOT_CONFIGURED = { status: "error", message: "Supabase is not configured." } as const;

/** Extras for every gym (inactive ones too), keyed by site_settings.id. */
export async function readGymExtras(
  supabase: SupabaseClient | null,
): Promise<V2Load<Record<string, GymExtras>>> {
  if (!supabase) return NOT_CONFIGURED;
  const { data, error } = await supabase
    .from("site_settings")
    .select("id, amenities, google_rating, google_review_count, google_reviews_url");
  return settle(error, () => {
    const out: Record<string, GymExtras> = {};
    for (const row of (data ?? []) as Array<{
      id: string;
      amenities: string[] | null;
      google_rating: number | string | null;
      google_review_count: number | null;
      google_reviews_url: string | null;
    }>) {
      out[row.id] = {
        amenities: row.amenities ?? [],
        google_rating: row.google_rating == null ? null : Number(row.google_rating),
        google_review_count: row.google_review_count,
        google_reviews_url: row.google_reviews_url,
      };
    }
    return out;
  });
}

/** "Ask me about" and PT level for every coach, keyed by trainers.id. */
export async function readTrainerExtras(
  supabase: SupabaseClient | null,
): Promise<V2Load<Record<string, TrainerExtras>>> {
  if (!supabase) return NOT_CONFIGURED;
  const { data, error } = await supabase.from("trainers").select("id, ask_me_about, pt_level");
  return settle(error, () => {
    const out: Record<string, TrainerExtras> = {};
    for (const row of (data ?? []) as Array<TrainerExtras & { id: string }>) {
      out[row.id] = { ask_me_about: row.ask_me_about, pt_level: row.pt_level };
    }
    return out;
  });
}

/** Every testimonial, published or not, in display order. */
export async function readTestimonials(
  supabase: SupabaseClient | null,
): Promise<V2Load<TestimonialRow[]>> {
  if (!supabase) return NOT_CONFIGURED;
  const { data, error } = await supabase
    .from("testimonials")
    .select("id, quote, first_name, member_since, location_id, display_order, is_published")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  return settle(error, () => (data ?? []) as TestimonialRow[]);
}

/** The single site_stats row. A missing row reads as the defaults. */
export async function readSiteStats(supabase: SupabaseClient | null): Promise<V2Load<SiteStats>> {
  if (!supabase) return NOT_CONFIGURED;
  const { data, error } = await supabase
    .from("site_stats")
    .select("member_count, show_member_count")
    .maybeSingle();
  return settle(error, () => {
    const row = data as SiteStats | null;
    return {
      member_count: row?.member_count ?? null,
      show_member_count: row?.show_member_count ?? false,
    };
  });
}
