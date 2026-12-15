"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { deleteTestimonial, saveTestimonial } from "@/lib/actions/content";
import {
  FIRST_MEMBER_YEAR,
  MAX_FIRST_NAME,
  MAX_QUOTE,
  MIGRATION_PENDING_NOTICE,
  MIN_PUBLISHED_TESTIMONIALS,
  MIN_QUOTE,
  validateTestimonial,
  type TestimonialRow,
  type V2Load,
} from "@/lib/admin-content";

/**
 * Testimonials — member quotes for the Home "Why members stay" block.
 *
 * New in V2 (table `testimonials`). Before the migration is applied the
 * section renders with the migration notice and nothing editable; the rest of
 * the Content page is unaffected. Validation runs here first, for instant
 * feedback, and again in the server action, which is the one that counts.
 */

interface Draft {
  id?: string;
  quote: string;
  firstName: string;
  memberSince: string;
  locationId: string;
  displayOrder: string;
  isPublished: boolean;
}

function toDraft(row: TestimonialRow): Draft {
  return {
    id: row.id,
    quote: row.quote,
    firstName: row.first_name,
    memberSince: row.member_since == null ? "" : String(row.member_since),
    locationId: row.location_id ?? "",
    displayOrder: String(row.display_order),
    isPublished: row.is_published,
  };
}

export function TestimonialsBoard({
  load,
  locations,
  canEdit,
  currentYear,
}: {
  load: V2Load<TestimonialRow[]>;
  locations: Array<{ id: string; name: string }>;
  canEdit: boolean;
  /** From the server, so the form's year limit can't disagree with it. */
  currentYear: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);

  const live = load.status === "ready";
  const rows = load.status === "ready" ? load.data : [];
  const published = rows.filter((row) => row.is_published).length;
  const showing = published >= MIN_PUBLISHED_TESTIMONIALS;
  // `locations` lists active gyms only; a quote can outlive its gym's listing.
  const gymName = (id: string | null) =>
    id == null
      ? "No gym set"
      : (locations.find((l) => l.id === id)?.name ?? "Gym not listed");

  function run(action: () => Promise<{ ok: boolean; message?: string }>, done: string) {
    setMessage(null);
    setNotice(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setMessage(result.message ?? "That didn't work.");
        return;
      }
      setDraft(null);
      setNotice(done);
      router.refresh();
    });
  }

  function save(next: Draft, done: string) {
    const input = {
      id: next.id,
      quote: next.quote,
      firstName: next.firstName,
      memberSince: next.memberSince,
      locationId: next.locationId,
      displayOrder: next.displayOrder,
      isPublished: next.isPublished,
    };
    // Same checks the server runs — just sooner.
    const checked = validateTestimonial(input, currentYear);
    if (!checked.ok) {
      setNotice(null);
      setMessage(checked.message);
      return;
    }
    run(() => saveTestimonial(input), done);
  }

  function startNew() {
    setMessage(null);
    setNotice(null);
    setDraft({
      quote: "",
      firstName: "",
      memberSince: "",
      locationId: locations.length === 1 ? locations[0].id : "",
      displayOrder: String(
        rows.reduce((max, row) => Math.max(max, row.display_order), 0) + 1,
      ),
      isPublished: false,
    });
  }

  return (
    <section id="testimonials" aria-labelledby="testimonials-title" className="scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="testimonials-title"
            className="m-0 font-display text-[18px] font-semibold uppercase"
          >
            Testimonials{live ? ` (${rows.length})` : ""}
          </h2>
          <p className="m-0 mt-1 max-w-[62ch] text-[13px] leading-[1.6] text-muted">
            Member quotes for the &ldquo;Why members stay&rdquo; block on the
            homepage.
          </p>
        </div>
        {canEdit ? (
          <Button size="sm" disabled={!live || pending} onClick={startNew}>
            Add a testimonial
          </Button>
        ) : null}
      </div>

      {/* The rules, where nobody can miss them. */}
      <div className="mb-4 rounded-card border-2 border-accent bg-accent-soft p-4 text-[14px] leading-[1.6] text-text sm:p-5">
        <p className="m-0 font-semibold">
          The Home page shows this block only when at least{" "}
          {MIN_PUBLISHED_TESTIMONIALS} testimonials are published.
        </p>
        <p className="m-0 mt-1">
          Use members&rsquo; real words, with their permission; first name and
          gym only.
        </p>
        {live ? (
          <p className="m-0 mt-3 text-[13px]">
            <span
              className={`mr-2 inline-block rounded-pill px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.1em] ${
                showing ? "bg-accent text-accent-ink" : "border border-line-strong text-muted"
              }`}
            >
              {showing ? "Showing on Home" : "Hidden on Home"}
            </span>
            {published} published
            {showing
              ? "."
              : ` — publish ${MIN_PUBLISHED_TESTIMONIALS - published} more to show the block.`}
          </p>
        ) : null}
      </div>

      {load.status === "pending" ? (
        <p
          role="note"
          className="m-0 rounded-field border border-warn bg-warn-soft p-3 text-[13px] font-semibold leading-[1.55] text-text"
        >
          {MIGRATION_PENDING_NOTICE}.
        </p>
      ) : load.status === "error" ? (
        <p
          role="note"
          className="m-0 rounded-field border border-accent bg-accent-soft p-3 text-[13px] leading-[1.55] text-text"
        >
          Couldn&rsquo;t load testimonials: {load.message}
        </p>
      ) : null}

      {message ? (
        <p
          className="m-0 mb-4 rounded-field border border-accent bg-accent-soft p-3 text-[13px] text-text"
          role="alert"
        >
          {message}
        </p>
      ) : null}
      {notice ? (
        <p className="m-0 mb-4 text-[13px] font-semibold text-ok" role="status">
          {notice}
        </p>
      ) : null}

      {live && draft ? (
        <TestimonialForm
          draft={draft}
          locations={locations}
          currentYear={currentYear}
          pending={pending}
          onChange={setDraft}
          onCancel={() => setDraft(null)}
          onSave={() => save(draft, draft.id ? "Testimonial saved." : "Testimonial added.")}
        />
      ) : null}

      {live && rows.length === 0 && !draft ? (
        <p className="m-0 rounded-card border border-dashed border-line px-5 py-10 text-center text-[13px] text-muted">
          No testimonials yet. The block stays hidden on the homepage until{" "}
          {MIN_PUBLISHED_TESTIMONIALS} are published.
        </p>
      ) : null}

      {live && rows.length > 0 ? (
        <ul className="m-0 list-none overflow-hidden rounded-card border border-line p-0">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center gap-3 border-b border-line bg-bg px-4 py-3 last:border-b-0"
            >
              <div className="min-w-0 flex-[1_1_260px]">
                <p className="m-0 line-clamp-2 text-[14px] leading-[1.5] text-text">
                  &ldquo;{row.quote}&rdquo;
                </p>
                <p className="m-0 mt-1 text-[12px] text-muted">
                  {row.first_name} · {gymName(row.location_id)}
                  {row.member_since ? ` · member since ${row.member_since}` : ""}
                  {` · order ${row.display_order}`}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-pill px-3 py-1 text-[10px] font-bold uppercase tracking-[.08em] ${
                  row.is_published ? "bg-accent text-accent-ink" : "border border-line text-muted"
                }`}
              >
                {row.is_published ? "Published" : "Draft"}
              </span>
              {canEdit ? (
                <span className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setMessage(null);
                      setNotice(null);
                      setDraft(toDraft(row));
                    }}
                    className="min-h-11 cursor-pointer rounded-pill border border-line bg-transparent px-4 py-2 text-[11px] font-bold uppercase tracking-[.08em] text-text disabled:opacity-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      save(
                        { ...toDraft(row), isPublished: !row.is_published },
                        row.is_published ? "Unpublished." : "Published.",
                      )
                    }
                    className="min-h-11 cursor-pointer rounded-pill border border-line bg-transparent px-4 py-2 text-[11px] font-bold uppercase tracking-[.08em] text-text disabled:opacity-50"
                  >
                    {row.is_published ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      if (
                        !window.confirm(
                          `Delete ${row.first_name}'s testimonial? This can't be undone.`,
                        )
                      ) {
                        return;
                      }
                      run(() => deleteTestimonial(row.id), "Testimonial deleted.");
                    }}
                    className="min-h-11 cursor-pointer border-0 bg-transparent px-1 text-[11px] uppercase tracking-[.08em] text-muted underline disabled:opacity-50"
                  >
                    Delete
                  </button>
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function TestimonialForm({
  draft,
  locations,
  currentYear,
  pending,
  onChange,
  onCancel,
  onSave,
}: {
  draft: Draft;
  locations: Array<{ id: string; name: string }>;
  currentYear: number;
  pending: boolean;
  onChange: (draft: Draft) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    onChange({ ...draft, [key]: value });
  const length = draft.quote.trim().length;

  return (
    <form
      className="mb-4 rounded-card border border-accent bg-surface p-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <div className="mb-4 font-display text-[16px] font-semibold uppercase">
        {draft.id ? "Edit testimonial" : "New testimonial"}
      </div>

      <div className="grid gap-3">
        <Textarea
          id="q-quote"
          label="Quote"
          rows={4}
          required
          placeholder="The member's own words, as they gave them."
          value={draft.quote}
          onChange={(e) => set("quote", e.target.value)}
          hint={`${length}/${MAX_QUOTE} characters · at least ${MIN_QUOTE}. Leave out the quote marks — the site adds them.`}
        />

        <div className="grid gap-3 md:grid-cols-2">
          <Input
            id="q-name"
            label="First name"
            required
            maxLength={MAX_FIRST_NAME}
            autoComplete="off"
            placeholder="e.g. Priya"
            value={draft.firstName}
            onChange={(e) => set("firstName", e.target.value)}
            hint="First name only — never a surname."
          />
          <Select
            id="q-gym"
            label="Gym"
            required
            value={draft.locationId}
            onChange={(e) => set("locationId", e.target.value)}
          >
            <option value="" disabled>
              Choose a gym
            </option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </Select>
          <Input
            id="q-since"
            label="Member since (optional)"
            type="number"
            inputMode="numeric"
            min={FIRST_MEMBER_YEAR}
            max={currentYear}
            step={1}
            placeholder={`e.g. ${currentYear - 2}`}
            value={draft.memberSince}
            onChange={(e) => set("memberSince", e.target.value)}
            hint="The year they joined. Blank leaves it out."
          />
          <Input
            id="q-order"
            label="Display order"
            type="number"
            inputMode="numeric"
            step={1}
            value={draft.displayOrder}
            onChange={(e) => set("displayOrder", e.target.value)}
            hint="Lower numbers show first."
          />
        </div>

        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-[12px] font-bold uppercase tracking-[.08em] text-text">
          <input
            type="checkbox"
            className="h-4 w-4 accent-accent"
            checked={draft.isPublished}
            onChange={(e) => set("isPublished", e.target.checked)}
          />
          Published — show on the website
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save testimonial"}
        </Button>
        <Button variant="outline" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
