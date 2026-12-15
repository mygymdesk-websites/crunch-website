import { describe, expect, it } from "vitest";

import {
  MAX_AMENITIES,
  MIN_PUBLISHED_TESTIMONIALS,
  isSchemaMissing,
  memberCountPreview,
  normaliseAmenities,
  parseGoogleRating,
  parseHttpsUrl,
  parseWholeNumber,
  readGymExtras,
  readSiteStats,
  readTestimonials,
  validateGymExtras,
  validateSiteStats,
  validateTestimonial,
  validateTrainerExtras,
} from "../admin-content";
import { MIN_TESTIMONIALS, memberCountLabel } from "../site-content";

const GYM = "6f1c2d3e-4b5a-4c6d-8e7f-9a0b1c2d3e4f";

describe("isSchemaMissing", () => {
  it("recognises the errors PostgREST returns before the migration", () => {
    expect(isSchemaMissing({ code: "42703", message: "column trainers.ask_me_about does not exist" })).toBe(true);
    expect(
      isSchemaMissing({ code: "PGRST205", message: "Could not find the table 'public.testimonials' in the schema cache" }),
    ).toBe(true);
    expect(
      isSchemaMissing({
        code: "PGRST204",
        message: "Could not find the 'amenities' column of 'site_settings' in the schema cache",
      }),
    ).toBe(true);
    expect(isSchemaMissing({ code: "42P01", message: 'relation "public.site_stats" does not exist' })).toBe(true);
  });

  it("does not mistake real failures for a pending migration", () => {
    expect(isSchemaMissing(null)).toBe(false);
    expect(isSchemaMissing({ code: "42501", message: "permission denied for table testimonials" })).toBe(false);
    expect(isSchemaMissing({ code: "23514", message: "violates check constraint" })).toBe(false);
    expect(isSchemaMissing({ code: "PGRST203", message: "Could not choose the best candidate function" })).toBe(false);
    expect(isSchemaMissing({ code: "", message: "TypeError: fetch failed" })).toBe(false);
  });
});

describe("normaliseAmenities", () => {
  it("trims, collapses spaces, drops empties and case-insensitive duplicates, keeps order", () => {
    const result = normaliseAmenities(["  Steam  room ", "", "Lockers", "   ", "steam room", "Parking"]);
    expect(result).toEqual({ ok: true, value: ["Steam room", "Lockers", "Parking"] });
  });

  it("ignores non-string form entries", () => {
    expect(normaliseAmenities([42 as unknown, null, "Sauna"])).toEqual({ ok: true, value: ["42", "Sauna"] });
  });

  it(`allows ${MAX_AMENITIES} and refuses more`, () => {
    const many = Array.from({ length: MAX_AMENITIES + 2 }, (_, i) => `Amenity ${i + 1}`);
    expect(normaliseAmenities(many.slice(0, MAX_AMENITIES)).ok).toBe(true);
    const over = normaliseAmenities(many);
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.message).toMatch(/remove 2/);
  });

  it("refuses a single over-long item", () => {
    expect(normaliseAmenities(["x".repeat(61)]).ok).toBe(false);
  });
});

describe("parseGoogleRating", () => {
  it("blank means hidden", () => {
    expect(parseGoogleRating("")).toEqual({ ok: true, value: null });
    expect(parseGoogleRating("   ")).toEqual({ ok: true, value: null });
  });

  it("accepts 1.0–5.0 with one decimal, and a comma decimal", () => {
    expect(parseGoogleRating("4.7")).toEqual({ ok: true, value: 4.7 });
    expect(parseGoogleRating("5")).toEqual({ ok: true, value: 5 });
    expect(parseGoogleRating("1.0")).toEqual({ ok: true, value: 1 });
    expect(parseGoogleRating("4,6")).toEqual({ ok: true, value: 4.6 });
    expect(parseGoogleRating("4.70")).toEqual({ ok: true, value: 4.7 });
  });

  it("refuses out-of-range, extra precision and junk", () => {
    expect(parseGoogleRating("0.9").ok).toBe(false);
    expect(parseGoogleRating("5.1").ok).toBe(false);
    expect(parseGoogleRating("4.75").ok).toBe(false);
    expect(parseGoogleRating("-4").ok).toBe(false);
    expect(parseGoogleRating("four").ok).toBe(false);
  });
});

describe("parseWholeNumber", () => {
  it("accepts grouped digits and blank", () => {
    expect(parseWholeNumber("1,266", "Count", 0, 10_000)).toEqual({ ok: true, value: 1266 });
    expect(parseWholeNumber("", "Count", 0, 10_000)).toEqual({ ok: true, value: null });
    expect(parseWholeNumber(12, "Count", 0, 10_000)).toEqual({ ok: true, value: 12 });
  });

  it("refuses negatives, decimals and out-of-range values", () => {
    expect(parseWholeNumber("-1", "Count", 0, 10)).toEqual({ ok: false, message: "Count can't be negative." });
    expect(parseWholeNumber("1.5", "Count", 0, 10).ok).toBe(false);
    expect(parseWholeNumber("11", "Count", 0, 10).ok).toBe(false);
  });
});

describe("parseHttpsUrl", () => {
  it("accepts https and blank", () => {
    expect(parseHttpsUrl("https://g.page/r/abc123/review", "Link")).toEqual({
      ok: true,
      value: "https://g.page/r/abc123/review",
    });
    expect(parseHttpsUrl("", "Link")).toEqual({ ok: true, value: null });
  });

  it("refuses http, other schemes and bare text", () => {
    expect(parseHttpsUrl("http://g.page/r/abc", "Link").ok).toBe(false);
    expect(parseHttpsUrl("javascript:alert(1)", "Link").ok).toBe(false);
    expect(parseHttpsUrl("g.page/r/abc", "Link").ok).toBe(false);
  });
});

describe("validateGymExtras", () => {
  it("returns database-shaped values", () => {
    expect(
      validateGymExtras({
        amenities: ["Sauna", " Lockers "],
        rating: "4.8",
        reviewCount: "312",
        reviewsUrl: "https://g.page/r/x",
      }),
    ).toEqual({
      ok: true,
      value: {
        amenities: ["Sauna", "Lockers"],
        google_rating: 4.8,
        google_review_count: 312,
        google_reviews_url: "https://g.page/r/x",
      },
    });
  });

  it("all blank clears everything", () => {
    expect(validateGymExtras({ amenities: [], rating: "", reviewCount: "", reviewsUrl: "" })).toEqual({
      ok: true,
      value: { amenities: [], google_rating: null, google_review_count: null, google_reviews_url: null },
    });
  });

  it("stops at the first bad field", () => {
    const result = validateGymExtras({ amenities: [], rating: "6", reviewCount: "-1", reviewsUrl: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toMatch(/rating/i);
  });
});

describe("validateTrainerExtras", () => {
  it("trims, nulls blanks and drops a typed 'Ask me about' prefix", () => {
    expect(validateTrainerExtras({ askMeAbout: "Ask me about: tight hamstrings", ptLevel: " Level 3 " })).toEqual({
      ok: true,
      value: { ask_me_about: "tight hamstrings", pt_level: "Level 3" },
    });
    expect(validateTrainerExtras({ askMeAbout: "  ", ptLevel: "" })).toEqual({
      ok: true,
      value: { ask_me_about: null, pt_level: null },
    });
  });

  it("enforces the 80 / 40 character limits", () => {
    expect(validateTrainerExtras({ askMeAbout: "a".repeat(80), ptLevel: "b".repeat(40) }).ok).toBe(true);
    expect(validateTrainerExtras({ askMeAbout: "a".repeat(81), ptLevel: "" }).ok).toBe(false);
    expect(validateTrainerExtras({ askMeAbout: "", ptLevel: "b".repeat(41) }).ok).toBe(false);
  });
});

describe("validateTestimonial", () => {
  const base = {
    quote: "The coaches actually remember your name.",
    firstName: "Priya",
    memberSince: "2021",
    locationId: GYM,
    displayOrder: "2",
    isPublished: true,
  };

  it("returns database-shaped values", () => {
    expect(validateTestimonial(base, 2026)).toEqual({
      ok: true,
      value: {
        quote: "The coaches actually remember your name.",
        first_name: "Priya",
        member_since: 2021,
        location_id: GYM,
        display_order: 2,
        is_published: true,
      },
    });
  });

  it("strips one pair of wrapping quote marks and collapses whitespace", () => {
    const result = validateTestimonial({ ...base, quote: "  “Best gym\n\nin  the city, honestly.”  " }, 2026);
    expect(result.ok && result.value.quote).toBe("Best gym in the city, honestly.");
  });

  it("enforces the 10–600 quote length", () => {
    expect(validateTestimonial({ ...base, quote: "Too short" }, 2026).ok).toBe(false);
    expect(validateTestimonial({ ...base, quote: "x".repeat(10) }, 2026).ok).toBe(true);
    expect(validateTestimonial({ ...base, quote: "x".repeat(600) }, 2026).ok).toBe(true);
    expect(validateTestimonial({ ...base, quote: "x".repeat(601) }, 2026).ok).toBe(false);
  });

  it("first name only, up to 40 characters", () => {
    expect(validateTestimonial({ ...base, firstName: "" }, 2026).ok).toBe(false);
    expect(validateTestimonial({ ...base, firstName: "Priya Sharma" }, 2026).ok).toBe(false);
    expect(validateTestimonial({ ...base, firstName: "Mary-Ann" }, 2026).ok).toBe(true);
    expect(validateTestimonial({ ...base, firstName: "x".repeat(41) }, 2026).ok).toBe(false);
  });

  it("member since is optional, 2000 to this year", () => {
    expect(validateTestimonial({ ...base, memberSince: "" }, 2026)).toMatchObject({
      ok: true,
      value: { member_since: null },
    });
    expect(validateTestimonial({ ...base, memberSince: "1999" }, 2026).ok).toBe(false);
    expect(validateTestimonial({ ...base, memberSince: "2027" }, 2026).ok).toBe(false);
    expect(validateTestimonial({ ...base, memberSince: "20.5" }, 2026).ok).toBe(false);
  });

  it("needs a gym, defaults the order, and only publishes on an explicit true", () => {
    expect(validateTestimonial({ ...base, locationId: "" }, 2026).ok).toBe(false);
    expect(validateTestimonial({ ...base, locationId: "not-a-uuid" }, 2026).ok).toBe(false);
    expect(validateTestimonial({ ...base, displayOrder: "" }, 2026)).toMatchObject({
      ok: true,
      value: { display_order: 0 },
    });
    expect(validateTestimonial({ ...base, isPublished: "true" }, 2026)).toMatchObject({
      ok: true,
      value: { is_published: false },
    });
  });
});

describe("validateSiteStats", () => {
  it("accepts a count, and blank when switched off", () => {
    expect(validateSiteStats({ memberCount: "1,266", show: true })).toEqual({
      ok: true,
      value: { member_count: 1266, show_member_count: true },
    });
    expect(validateSiteStats({ memberCount: "", show: false })).toEqual({
      ok: true,
      value: { member_count: null, show_member_count: false },
    });
  });

  it("refuses showing nothing, and negatives", () => {
    expect(validateSiteStats({ memberCount: "", show: true }).ok).toBe(false);
    expect(validateSiteStats({ memberCount: "-5", show: false }).ok).toBe(false);
  });
});

describe("memberCountPreview", () => {
  it("rounds down to the nearest 100", () => {
    expect(memberCountPreview(1266, true)).toBe("1,200+");
    expect(memberCountPreview(1200, true)).toBe("1,200+");
    expect(memberCountPreview(99, true)).toBeNull();
    expect(memberCountPreview(1266, false)).toBeNull();
    expect(memberCountPreview(null, true)).toBeNull();
  });

  it("matches the public site's label exactly", () => {
    for (const count of [null, 0, 99, 100, 1266, 15_430, 123_456]) {
      for (const show of [true, false]) {
        expect(memberCountPreview(count, show)).toBe(memberCountLabel(count, show));
      }
    }
  });

  it("uses the same publish threshold as the Home page", () => {
    expect(MIN_PUBLISHED_TESTIMONIALS).toBe(MIN_TESTIMONIALS);
  });
});

/** A stand-in for the PostgREST builder: chainable, then awaited once. */
function fakeClient(result: { data: unknown; error: { code: string; message: string } | null }) {
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "order", "eq"]) builder[method] = () => builder;
  builder.maybeSingle = () => Promise.resolve(result);
  builder.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return { from: () => builder } as never;
}

describe("readers", () => {
  it("report 'pending' when the migration is not applied", async () => {
    const missingTable = { code: "PGRST205", message: "Could not find the table 'public.testimonials' in the schema cache" };
    expect(await readTestimonials(fakeClient({ data: null, error: missingTable }))).toEqual({ status: "pending" });
    const missingColumn = { code: "42703", message: "column site_settings.amenities does not exist" };
    expect(await readGymExtras(fakeClient({ data: null, error: missingColumn }))).toEqual({ status: "pending" });
  });

  it("report other failures as errors, not as pending", async () => {
    const denied = { code: "42501", message: "permission denied" };
    expect(await readSiteStats(fakeClient({ data: null, error: denied }))).toEqual({
      status: "error",
      message: "permission denied",
    });
    expect(await readSiteStats(null)).toMatchObject({ status: "error" });
  });

  it("shape the data when it is there", async () => {
    const rows = [
      { id: "a", amenities: ["Sauna"], google_rating: "4.6", google_review_count: 210, google_reviews_url: null },
      { id: "b", amenities: null, google_rating: null, google_review_count: null, google_reviews_url: null },
    ];
    expect(await readGymExtras(fakeClient({ data: rows, error: null }))).toEqual({
      status: "ready",
      data: {
        a: { amenities: ["Sauna"], google_rating: 4.6, google_review_count: 210, google_reviews_url: null },
        b: { amenities: [], google_rating: null, google_review_count: null, google_reviews_url: null },
      },
    });
    expect(await readSiteStats(fakeClient({ data: null, error: null }))).toEqual({
      status: "ready",
      data: { member_count: null, show_member_count: false },
    });
  });
});
