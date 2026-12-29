"use server";

import { revalidatePath, updateTag } from "next/cache";

import { canEditSettings, getAdminGate } from "@/lib/admin-auth";
import {
  MIGRATION_PENDING_NOTICE,
  isSchemaMissing,
  validateGymExtras,
  type GymExtras,
} from "@/lib/admin-content";
import { SITE_SETTINGS_TAG } from "@/lib/site-settings";
import { SITE_CONTENT_TAG } from "@/lib/trainers";
import { mapEmbedSrc } from "@/lib/location-format";
import { getServerSupabase } from "@/lib/supabase/server";
import type { OpeningHoursRow } from "@/lib/supabase/types";

/**
 * Site-settings updates.
 *
 * Deliberately uses the CALLER'S session, not the service role. The write
 * therefore has to satisfy the `site_settings_admin_write` RLS policy, which
 * calls `is_admin()` — so the database enforces the gate independently of this
 * function. A bug here cannot become a privilege escalation.
 */

export interface UpdateLocationResult {
  ok: boolean;
  message: string;
  /** Saved, but with a caveat the admin should read (V2 extras dropped). */
  warning?: boolean;
}

function text(form: FormData, key: string): string | null {
  const value = form.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** Parse the repeating "label / value" hours rows out of the form. */
function hoursFrom(form: FormData): OpeningHoursRow[] {
  const labels = form.getAll("hours_label");
  const values = form.getAll("hours_value");

  return labels
    .map((label, index) => ({
      label: String(label).trim(),
      value: String(values[index] ?? "").trim(),
    }))
    .filter((row) => row.label.length > 0 && row.value.length > 0);
}

export async function updateLocation(
  form: FormData,
): Promise<UpdateLocationResult> {
  const gate = await getAdminGate();
  if (gate.status !== "ok") {
    return { ok: false, message: "You are not signed in as an admin." };
  }
  if (!canEditSettings(gate.admin)) {
    return {
      ok: false,
      message: "Your role is read-only. Ask an owner or manager to make this change.",
    };
  }

  const id = text(form, "id");
  if (!id) return { ok: false, message: "Missing location id." };

  const supabase = await getServerSupabase();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  // `slug` is intentionally absent: it is referenced by enquiry snapshots,
  // cookies and (later) order rows, so renaming it silently orphans data.
  // Changing a slug is a deliberate migration, not a form field.
  const patch = {
    name: text(form, "name"),
    short_name: text(form, "short_name"),
    address_line1: text(form, "address_line1"),
    address_line2: text(form, "address_line2"),
    city: text(form, "city"),
    state: text(form, "state"),
    postal_code: text(form, "postal_code"),
    transit_note: text(form, "transit_note"),
    phone: text(form, "phone"),
    whatsapp: text(form, "whatsapp"),
    email: text(form, "email"),
    hours_summary: text(form, "hours_summary"),
    hours: hoursFrom(form),
    closed_note: text(form, "closed_note"),
    // Normalised on the way in, so the column holds a src rather than whatever
    // Google's Embed tab put on the clipboard. Anything that is not a Maps
    // embed becomes null and the card falls back to its placeholder.
    map_embed_url: mapEmbedSrc(text(form, "map_embed_url")),
    map_link_url: text(form, "map_link_url"),
    socials: {
      instagram: text(form, "social_instagram"),
      facebook: text(form, "social_facebook"),
      youtube: text(form, "social_youtube"),
      whatsapp: text(form, "social_whatsapp"),
    },
    // Uploaded via the image picker, which writes the resulting public URL
    // into a hidden field — the form still saves plain strings.
    card_image_url: text(form, "card_image_url"),
    hero_image_url: text(form, "hero_image_url"),
    mgd_location_id: text(form, "mgd_location_id"),
    // Uppercased because the CHECK constraint expects the canonical form, and
    // people type GSTINs in lower case. Blank stays NULL so the footer omits
    // the line rather than rendering an empty "GSTIN".
    gstin: text(form, "gstin")?.toUpperCase() ?? null,
    display_order: Number(form.get("display_order") ?? 0) || 0,
    is_active: form.get("is_active") === "on",
  };

  for (const required of [
    "name",
    "short_name",
    "address_line1",
    "city",
    "state",
    "postal_code",
    "phone",
    "email",
    "hours_summary",
  ] as const) {
    if (!patch[required]) {
      return { ok: false, message: `${required.replace(/_/g, " ")} is required.` };
    }
  }

  // V2 display extras (migration 20261215090000) ride on the same form, but
  // only when the editor rendered them live — it adds the `v2_extras` marker
  // only once the columns exist. Without the marker the patch is exactly what
  // it was before V2, so a pre-migration database never sees the new columns.
  let extras: GymExtras | null = null;
  if (form.get("v2_extras") === "1") {
    const checked = validateGymExtras({
      amenities: form.getAll("amenity"),
      rating: form.get("google_rating"),
      reviewCount: form.get("google_review_count"),
      reviewsUrl: form.get("google_reviews_url"),
    });
    if (!checked.ok) return { ok: false, message: checked.message };
    extras = checked.value;
  }

  const write = (values: Record<string, unknown>) =>
    supabase.from("site_settings").update(values).eq("id", id);

  let { error } = await write(extras ? { ...patch, ...extras } : patch);
  let result: UpdateLocationResult = { ok: true, message: "Saved." };

  // The columns disappeared between page load and save. The combined write
  // failed as a whole, so retry the pre-V2 patch alone and say what was left.
  if (error && extras && isSchemaMissing(error)) {
    ({ error } = await write(patch));
    result = {
      ok: true,
      warning: true,
      message: `Gym details saved. The V2 display extras were not: ${MIGRATION_PENDING_NOTICE}.`,
    };
    extras = null;
  }

  if (error) {
    // RLS refusing the write surfaces here as a Postgres error rather than a
    // silent no-op, because the policy is on UPDATE not SELECT.
    return { ok: false, message: `Could not save: ${error.message}` };
  }

  // Locations feed the header, footer and every location-aware surface.
  // `updateTag` rather than `revalidateTag`: this is a Server Action, and the
  // admin must see their own save reflected on the very next render, not on the
  // one after. The tag drops the cross-request data cache; the path drops the
  // rendered pages. Both are needed — without the tag the pages would
  // re-render against a cached copy of the old row.
  updateTag(SITE_SETTINGS_TAG);
  // The public site reads the extras through the `site_settings_extras` view,
  // cached under the site-content tag, not the site-settings one.
  if (extras) updateTag(SITE_CONTENT_TAG);
  revalidatePath("/", "layout");

  return result;
}
