"use client";

import { useEffect, useRef, useState, useTransition } from "react";

import { uploadImage } from "@/lib/actions/content";
import {
  updateLocation,
  type UpdateLocationResult,
} from "@/lib/actions/site-settings";
import {
  EMPTY_GYM_EXTRAS,
  MAX_AMENITIES,
  MAX_AMENITY_LENGTH,
  MIGRATION_PENDING_NOTICE,
  type GymExtras,
  type V2Load,
} from "@/lib/admin-content";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { Input } from "@/components/ui/Field";
import { Heading } from "@/components/ui/Primitives";
import type { SiteLocationAdmin } from "@/lib/supabase/types";

/**
 * The Site Settings editor: one card per location.
 *
 * `slug` is shown read-only on purpose — enquiry rows, the location cookie and
 * (from Phase 5) order rows all snapshot it, so renaming it in a form would
 * quietly orphan data. Changing a slug is a deliberate migration.
 *
 * `extras` carries the V2 display extras, read in a query of their own so the
 * card above keeps working before the V2 migration is applied.
 */
export function LocationEditor({
  location,
  canEdit,
  extras,
}: {
  location: SiteLocationAdmin;
  canEdit: boolean;
  extras: V2Load<GymExtras>;
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<UpdateLocationResult | null>(null);
  const [hours, setHours] = useState(
    location.hours.length > 0
      ? location.hours
      : [{ label: "Monday – Sunday", value: "" }],
  );

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setResult(null);
    startTransition(async () => {
      setResult(await updateLocation(form));
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-[16px] border border-line bg-surface p-6"
    >
      <input type="hidden" name="id" value={location.id} />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Heading as="h2" size="card" className="!text-[20px]">
          {location.short_name}
        </Heading>
        <code className="rounded bg-surface2 px-2 py-1 font-mono text-[11px] text-muted">
          /{location.slug}
        </code>
      </div>

      <FieldSet legend="Identity">
        <Input
          id={`${location.id}-name`}
          name="name"
          label="Full name"
          showLabel
          defaultValue={location.name}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-short`}
          name="short_name"
          label="Short name (header pill, chips)"
          showLabel
          defaultValue={location.short_name}
          disabled={!canEdit}
        />
      </FieldSet>

      <FieldSet legend="Address">
        <Input
          id={`${location.id}-l1`}
          name="address_line1"
          label="Address line 1"
          showLabel
          defaultValue={location.address_line1}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-l2`}
          name="address_line2"
          label="Address line 2"
          showLabel
          defaultValue={location.address_line2 ?? ""}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-city`}
          name="city"
          label="City"
          showLabel
          defaultValue={location.city}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-state`}
          name="state"
          label="State"
          showLabel
          defaultValue={location.state}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-pin`}
          name="postal_code"
          label="PIN code"
          showLabel
          defaultValue={location.postal_code}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-transit`}
          name="transit_note"
          label="Transit note"
          showLabel
          defaultValue={location.transit_note ?? ""}
          hint="e.g. 4 min from the nearest metro · parking on site"
          disabled={!canEdit}
        />
      </FieldSet>

      <FieldSet legend="Contact">
        <Input
          id={`${location.id}-phone`}
          name="phone"
          label="Phone (E.164, e.g. +919000000000)"
          showLabel
          defaultValue={location.phone}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-wa`}
          name="whatsapp"
          label="WhatsApp number"
          showLabel
          defaultValue={location.whatsapp ?? ""}
          hint="Leave blank to use the phone number."
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-email`}
          name="email"
          label="Email"
          showLabel
          type="email"
          defaultValue={location.email}
          disabled={!canEdit}
        />
      </FieldSet>

      <FieldSet legend="Hours">
        <Input
          id={`${location.id}-hours-summary`}
          name="hours_summary"
          label="One-line summary (header + footer)"
          showLabel
          defaultValue={location.hours_summary}
          hint="e.g. Mon–Sun · 05:00 – 23:00"
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-closed`}
          name="closed_note"
          label="Closure note"
          showLabel
          defaultValue={location.closed_note ?? ""}
          hint="e.g. Closed on Holi, Diwali and Independence Day."
          disabled={!canEdit}
        />
      </FieldSet>

      <div className="mb-5">
        <div className="mb-2.5 text-[11px] font-bold uppercase tracking-[.14em] text-muted">
          Per-day breakdown (Contact page)
        </div>
        <div className="grid gap-2.5">
          {hours.map((row, index) => (
            <div key={index} className="flex flex-wrap items-end gap-2.5">
              <Input
                id={`${location.id}-hl-${index}`}
                name="hours_label"
                label={`Day label ${index + 1}`}
                showLabel={false}
                defaultValue={row.label}
                placeholder="Monday – Friday"
                className="min-w-[160px] flex-auto"
                disabled={!canEdit}
              />
              <Input
                id={`${location.id}-hv-${index}`}
                name="hours_value"
                label={`Hours ${index + 1}`}
                showLabel={false}
                defaultValue={row.value}
                placeholder="05:30 – 22:30"
                className="min-w-[140px] flex-auto"
                disabled={!canEdit}
              />
              {canEdit ? (
                <button
                  type="button"
                  onClick={() =>
                    setHours((rows) => rows.filter((_, i) => i !== index))
                  }
                  className="min-h-11 cursor-pointer rounded-pill border border-line bg-transparent px-3 py-2 text-[11px] font-bold uppercase text-muted hover:border-accent"
                >
                  Remove
                </button>
              ) : null}
            </div>
          ))}
        </div>
        {canEdit ? (
          <Button
            variant="outline"
            size="xs"
            className="mt-2.5"
            onClick={() =>
              setHours((rows) => [...rows, { label: "", value: "" }])
            }
          >
            Add a row
          </Button>
        ) : null}
      </div>

      <FieldSet legend="Map & socials">
        <Input
          id={`${location.id}-embed`}
          name="map_embed_url"
          label="Google Maps embed"
          showLabel
          defaultValue={location.map_embed_url ?? ""}
          hint="Paste the whole embed code from Maps → Share → Embed a map, or just its URL — either works. A share link (maps.app.goo.gl) is NOT an embed and belongs in the field below. Blank shows a placeholder."
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-maplink`}
          name="map_link_url"
          label="Directions link"
          showLabel
          defaultValue={location.map_link_url ?? ""}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-ig`}
          name="social_instagram"
          label="Instagram URL"
          showLabel
          defaultValue={location.socials?.instagram ?? ""}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-fb`}
          name="social_facebook"
          label="Facebook URL"
          showLabel
          defaultValue={location.socials?.facebook ?? ""}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-yt`}
          name="social_youtube"
          label="YouTube URL"
          showLabel
          defaultValue={location.socials?.youtube ?? ""}
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-wal`}
          name="social_whatsapp"
          label="WhatsApp link"
          showLabel
          defaultValue={location.socials?.whatsapp ?? ""}
          hint="Blank builds a wa.me link from the WhatsApp number."
          disabled={!canEdit}
        />
      </FieldSet>

      <FieldSet legend="Photography">
        <ImageField
          name="card_image_url"
          label="Card photo"
          hint="The thumbnail on the location picker. Blank renders the striped placeholder."
          initial={location.card_image_url}
          canEdit={canEdit}
        />
        <ImageField
          name="hero_image_url"
          label="Branch hero"
          hint="Used where this gym has a page of its own."
          initial={location.hero_image_url}
          canEdit={canEdit}
        />
      </FieldSet>

      <FieldSet legend="MyGymDesk & display">
        <Input
          id={`${location.id}-mgd`}
          name="mgd_location_id"
          label="MyGymDesk branch UUID"
          showLabel
          defaultValue={location.mgd_location_id ?? ""}
          hint="From a locationId in an unfiltered Website API response. Required before this gym's classes, plans and stock can be filtered."
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-gstin`}
          name="gstin"
          label="GSTIN (this branch)"
          showLabel
          defaultValue={location.gstin ?? ""}
          hint="GST registration is state-wise, so each branch has its own. Leave blank and the footer omits the line entirely — it never shows a placeholder."
          disabled={!canEdit}
        />
        <Input
          id={`${location.id}-order`}
          name="display_order"
          label="Display order"
          showLabel
          type="number"
          defaultValue={String(location.display_order)}
          disabled={!canEdit}
        />
      </FieldSet>

      <V2Extras locationId={location.id} load={extras} canEdit={canEdit} />

      <label className="mb-5 flex cursor-pointer items-center gap-2.5 text-[13px] text-muted">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={location.is_active}
          disabled={!canEdit}
          className="h-4 w-4 accent-accent"
        />
        Active — shown in the location selector and on the site
      </label>

      {result ? (
        <p
          role="status"
          className={
            result.ok && !result.warning
              ? "m-0 mb-3.5 text-[13px] font-semibold text-ok"
              : `m-0 mb-3.5 rounded-field border p-3 text-[13px] leading-[1.55] text-text ${
                  result.ok
                    ? "border-warn bg-warn-soft"
                    : "border-accent bg-accent-soft"
                }`
          }
        >
          {result.message}
        </p>
      ) : null}

      {canEdit ? (
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      ) : (
        <p className="m-0 text-[13px] text-muted">
          Your role is read-only. Ask an owner or manager to make changes.
        </p>
      )}
    </form>
  );
}

function FieldSet({
  legend,
  children,
}: {
  legend: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="mb-5 border-0 p-0">
      <legend className="mb-2.5 text-[11px] font-bold uppercase tracking-[.14em] text-muted">
        {legend}
      </legend>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
        {children}
      </div>
    </fieldset>
  );
}

/**
 * An image picker that still saves through the surrounding form.
 *
 * Upload happens immediately — the file goes to storage and comes back as a
 * public URL — but the URL is then held in a hidden input, so the branch is
 * only actually repointed when the admin saves the card. That keeps one Save
 * button meaning one thing, rather than some fields committing on their own.
 */
function ImageField({
  name,
  label,
  hint,
  initial,
  canEdit,
}: {
  name: string;
  label: string;
  hint: string;
  initial: string | null;
  canEdit: boolean;
}) {
  const [url, setUrl] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid gap-2">
      <input type="hidden" name={name} value={url} />
      <div className="text-[11px] font-bold uppercase tracking-[.08em] text-muted">
        {label}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="h-[64px] w-[96px] shrink-0 overflow-hidden rounded-field">
          <CoverImage src={url || null} alt="" placeholderLabel="no photo" />
        </span>

        {canEdit ? (
          <>
            <label className="cursor-pointer rounded-pill border border-line px-4 py-2 text-[11px] font-bold uppercase tracking-[.08em]">
              {busy ? "Uploading…" : url ? "Replace" : "Upload"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setBusy(true);
                  setError(null);
                  const data = new FormData();
                  data.set("file", file);
                  const result = await uploadImage(data);
                  if (!result.ok) setError(result.message);
                  else if (result.url) setUrl(result.url);
                  setBusy(false);
                }}
              />
            </label>
            {url ? (
              <button
                type="button"
                onClick={() => setUrl("")}
                className="cursor-pointer border-0 bg-transparent text-[11px] uppercase tracking-[.08em] text-muted underline"
              >
                Remove
              </button>
            ) : null}
          </>
        ) : null}
      </div>

      <p className="m-0 text-[12px] leading-[1.5] text-muted">{error ?? hint}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// V2 display extras
// ---------------------------------------------------------------------------

/**
 * Amenities, Google rating, review count and reviews link — content the V2
 * boards draw that MyGymDesk does not hold. Saved by the card's one Save
 * button, like everything else here.
 *
 * Until the V2 migration is applied the group renders disabled with a notice,
 * and — because a disabled fieldset submits nothing — the `v2_extras` marker
 * is absent, so the save is byte-for-byte the pre-V2 one.
 */
function V2Extras({
  locationId,
  load,
  canEdit,
}: {
  locationId: string;
  load: V2Load<GymExtras>;
  canEdit: boolean;
}) {
  const live = load.status === "ready";
  const data = live ? load.data : EMPTY_GYM_EXTRAS;
  const id = (suffix: string) => `${locationId}-${suffix}`;

  return (
    <fieldset
      disabled={!live || !canEdit}
      aria-labelledby={id("v2-title")}
      className="mb-5 min-w-0 rounded-[14px] border border-line bg-surface2 p-4 sm:p-5"
    >
      {live && canEdit ? <input type="hidden" name="v2_extras" value="1" /> : null}

      <div className="mb-1 flex flex-wrap items-center gap-2">
        <span
          id={id("v2-title")}
          className="font-display text-[15px] font-semibold uppercase tracking-[.04em] text-text"
        >
          V2 display extras
        </span>
        <span className="rounded-pill border border-line px-2 py-0.5 text-[10px] font-bold uppercase tracking-[.1em] text-muted">
          New design
        </span>
      </div>
      <p className="m-0 mb-4 max-w-[70ch] text-[12px] leading-[1.55] text-muted">
        Blocks the new site draws that MyGymDesk doesn&rsquo;t hold. Each one
        stays hidden on the site until its field is filled.
      </p>

      {load.status === "pending" ? (
        <p
          role="note"
          className="m-0 mb-4 rounded-field border border-warn bg-warn-soft p-3 text-[13px] font-semibold leading-[1.55] text-text"
        >
          {MIGRATION_PENDING_NOTICE}.
        </p>
      ) : load.status === "error" ? (
        <p
          role="note"
          className="m-0 mb-4 rounded-field border border-accent bg-accent-soft p-3 text-[13px] leading-[1.55] text-text"
        >
          Couldn&rsquo;t load these fields ({load.message}). Saving this card
          leaves them exactly as they are.
        </p>
      ) : null}

      <AmenitiesEditor
        // Remount on a fresh load so the list reflects what was saved.
        key={data.amenities.join("\u0000")}
        locationId={locationId}
        initial={data.amenities}
        editable={live && canEdit}
      />

      <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3">
        <Input
          id={id("google-rating")}
          name="google_rating"
          label="Google rating"
          type="number"
          inputMode="decimal"
          min={1}
          max={5}
          step={0.1}
          placeholder="e.g. 4.7"
          defaultValue={data.google_rating == null ? "" : data.google_rating.toFixed(1)}
          hint="Shown next to testimonials on Home. 1.0–5.0; blank hides it."
        />
        <Input
          id={id("google-count")}
          name="google_review_count"
          label="Google review count"
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          placeholder="e.g. 312"
          defaultValue={data.google_review_count == null ? "" : String(data.google_review_count)}
          hint="Shown next to testimonials on Home."
        />
        <Input
          id={id("google-url")}
          name="google_reviews_url"
          label="Google reviews link"
          type="url"
          inputMode="url"
          pattern="https://.*"
          placeholder="https://g.page/r/…"
          defaultValue={data.google_reviews_url ?? ""}
          hint="Shown next to testimonials on Home. https:// links only."
        />
      </div>
    </fieldset>
  );
}

/**
 * An ordered list of short strings: add, remove, move up/down.
 *
 * Every row is a real `name="amenity"` input, so FormData carries the list in
 * on-screen order. Enter adds a row below instead of submitting the whole gym
 * card — the one thing a list editor inside a big form must not do.
 */
function AmenitiesEditor({
  locationId,
  initial,
  editable,
}: {
  locationId: string;
  initial: string[];
  editable: boolean;
}) {
  const [items, setItems] = useState(() =>
    initial.map((value, index) => ({ key: index, value })),
  );
  const nextKey = useRef(initial.length);
  const focusKey = useRef<number | null>(null);
  const inputId = (key: number) => `${locationId}-amenity-${key}`;

  useEffect(() => {
    if (focusKey.current == null) return;
    document.getElementById(inputId(focusKey.current))?.focus();
    focusKey.current = null;
  });

  const filled = items.filter((item) => item.value.trim()).length;
  const full = items.length >= MAX_AMENITIES;

  function add(at = items.length) {
    if (full) return;
    const key = nextKey.current++;
    focusKey.current = key;
    setItems((list) => [...list.slice(0, at), { key, value: "" }, ...list.slice(at)]);
  }

  function move(index: number, by: -1 | 1) {
    setItems((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + by, 0, item);
      return next;
    });
  }

  const labelId = `${locationId}-amenities-label`;

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <span
          id={labelId}
          className="text-[12px] font-semibold uppercase tracking-[.06em] text-text"
        >
          Amenities
        </span>
        <span className="text-[12px] tabular-nums text-muted">
          {filled} / {MAX_AMENITIES}
        </span>
      </div>
      <p className="m-0 mb-2.5 text-[12px] text-muted">
        Shown on the branch page; hidden when empty.
      </p>

      {items.length > 0 ? (
        <ol aria-labelledby={labelId} className="m-0 mb-2.5 grid list-none gap-2 p-0">
          {items.map((item, index) => (
            <li key={item.key} className="flex items-center gap-1.5">
              <div className="min-w-0 flex-auto">
                <Input
                  id={inputId(item.key)}
                  name="amenity"
                  label={`Amenity ${index + 1}`}
                  showLabel={false}
                  value={item.value}
                  maxLength={MAX_AMENITY_LENGTH}
                  placeholder="e.g. Steam room"
                  onChange={(event) => {
                    const value = event.target.value;
                    setItems((list) =>
                      list.map((row) => (row.key === item.key ? { ...row, value } : row)),
                    );
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    add(index + 1);
                  }}
                />
              </div>
              {editable ? (
                <>
                  <RowButton
                    label={`Move amenity ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </RowButton>
                  <RowButton
                    label={`Move amenity ${index + 1} down`}
                    disabled={index === items.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <path d="M12 5v14M6 13l6 6 6-6" />
                  </RowButton>
                  <RowButton
                    label={`Remove amenity ${index + 1}`}
                    onClick={() =>
                      setItems((list) => list.filter((row) => row.key !== item.key))
                    }
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </RowButton>
                </>
              ) : null}
            </li>
          ))}
        </ol>
      ) : (
        <p className="m-0 mb-2.5 rounded-field border border-dashed border-line px-3 py-3 text-[13px] text-muted">
          None yet — the Amenities block is hidden on this branch page.
        </p>
      )}

      {editable ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="xs" disabled={full} onClick={() => add()}>
            Add an amenity
          </Button>
          <span className="text-[12px] text-muted">
            {full
              ? `That's the maximum of ${MAX_AMENITIES}.`
              : "Blank rows are ignored. Press Enter for another row."}
          </span>
        </div>
      ) : null}
    </div>
  );
}

function RowButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-field border border-line bg-transparent text-text transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-line"
    >
      <svg
        aria-hidden="true"
        width={16}
        height={16}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </button>
  );
}
