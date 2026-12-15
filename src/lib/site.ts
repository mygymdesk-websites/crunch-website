/**
 * Site-wide constants that are NOT location data.
 *
 * Location names, addresses, phones, emails and hours are deliberately absent
 * from this file — they live in `site_settings` (see src/lib/site-settings.ts).
 */

export const SITE_NAME = "Crunch Fitness";

export const SITE_DESCRIPTION =
  "Free weights, strength machines and group classes across two floors — run by coaches who actually know your name.";

/** Legal / compliance strings shown in the footer and on invoices. */
export const LEGAL = {
  // GSTIN is per-location (GST registration is state-wise) and lives in
  // site_settings.gstin. It is NOT hardcoded here: the value that used to be
  // was lifted from the design mock — a fabricated tax number on a real gym's
  // site. The footer renders nothing until a real one is set.
  /** The disambiguation line the client asked for on every page. */
  disclaimer:
    "An independent Indian gym chain. Not affiliated with any international franchise of a similar name.",
  paymentsLine: "Payments by Razorpay · Shipping by Shiprocket",
  generalEmail: "hello@crunchfitness.in",
  privacyEmail: "privacy@crunchfitness.in",
} as const;

export function siteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ??
    "https://crunchfitness.in"
  );
}

/** Primary navigation, in the order the client's header draws it. */
export const NAV_LINKS = [
  { href: "/classes", label: "Classes" },
  { href: "/timetable", label: "Timetable" },
  { href: "/memberships", label: "Memberships" },
  { href: "/personal-training", label: "Personal training" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

/** Footer "Company" column. */
export const COMPANY_LINKS = [
  { href: "/about", label: "About" },
  { href: "/classes", label: "Classes" },
  { href: "/memberships", label: "Memberships" },
  { href: "/shop", label: "Shop" },
  { href: "/contact", label: "Contact" },
] as const;

/**
 * Policy pages. The client recommends a fifth (PT terms, from their policy
 * manual); it joins this list when the copy exists — no dead link before.
 */
export const POLICY_LINKS = [
  { href: "/policies/refund", label: "Refund policy" },
  { href: "/policies/guidelines", label: "Gym guidelines" },
  { href: "/policies/terms", label: "Terms of use" },
  { href: "/policies/privacy", label: "Privacy" },
] as const;

/** The brand line from the token sheet. */
export const TAGLINE = "Train. Transform. Thrive.";

/** Breakpoint the design uses to swap the header into hamburger mode. */
export const WIDE_MEDIA_QUERY = "(min-width: 1280px)";

/** Cookie/localStorage key for the visitor's chosen location. */
export const LOCATION_STORAGE_KEY = "cf.location";
export const THEME_STORAGE_KEY = "cf.theme";
export const CART_STORAGE_KEY = "cf.cart";
