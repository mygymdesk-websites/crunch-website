"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { saveSiteStats } from "@/lib/actions/content";
import {
  MAX_MEMBER_COUNT,
  MIGRATION_PENDING_NOTICE,
  memberCountPreview,
  parseWholeNumber,
  type SiteStats,
  type V2Load,
} from "@/lib/admin-content";

/**
 * The homepage member chip ("1,200+ members"): one number and an on/off
 * switch, stored in the single-row `site_stats` table (new in V2).
 *
 * The preview uses the same rounding as the public site, so what the admin
 * reads here is what visitors get.
 */
export function SiteStatsEditor({
  load,
  canEdit,
}: {
  load: V2Load<SiteStats>;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const live = load.status === "ready";
  const initial = load.status === "ready" ? load.data : null;

  const [count, setCount] = useState(
    initial?.member_count == null ? "" : String(initial.member_count),
  );
  const [show, setShow] = useState(initial?.show_member_count ?? false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const parsed = parseWholeNumber(count, "Member count", 0, MAX_MEMBER_COUNT);
  const label = parsed.ok ? memberCountPreview(parsed.value, show) : null;
  const why = !parsed.ok
    ? parsed.message
    : !show
      ? "Switched off."
      : parsed.value == null
        ? "No member count entered."
        : "Under 100 rounds down to nothing, so the chip stays hidden.";

  function save() {
    setResult(null);
    startTransition(async () => {
      const outcome = await saveSiteStats({ memberCount: count, show });
      if (!outcome.ok) {
        setResult({ ok: false, message: outcome.message });
        return;
      }
      setResult({ ok: true, message: "Saved." });
      router.refresh();
    });
  }

  return (
    <section id="member-count" aria-labelledby="member-count-title" className="scroll-mt-24">
      <h2
        id="member-count-title"
        className="m-0 mb-1 font-display text-[18px] font-semibold uppercase"
      >
        Member count
      </h2>
      <p className="m-0 mb-4 max-w-[62ch] text-[13px] leading-[1.6] text-muted">
        The &ldquo;members training with us&rdquo; chip in the homepage hero.
      </p>

      <form
        className="max-w-[560px] rounded-card border border-line bg-surface p-5"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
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
            Couldn&rsquo;t load the member count: {load.message}
          </p>
        ) : null}

        <fieldset disabled={!live || !canEdit} className="m-0 min-w-0 border-0 p-0">
          <legend className="sr-only">Member count</legend>
          <Input
            id="stats-count"
            label="Member count"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_MEMBER_COUNT}
            step={1}
            placeholder="e.g. 1266"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            hint="Shown rounded down to the nearest 100, e.g. 1,266 → '1,200+ members'."
          />

          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-[13px] font-semibold text-text">
            <input
              type="checkbox"
              className="h-4 w-4 accent-accent"
              checked={show}
              onChange={(e) => setShow(e.target.checked)}
            />
            Show on the homepage
          </label>

          {live ? (
            <p className="m-0 mt-2 rounded-field bg-surface2 px-3 py-2.5 text-[13px] leading-[1.55] text-text">
              {label ? (
                <>
                  After saving, the homepage shows{" "}
                  <b>&ldquo;{label} members&rdquo;</b>.
                </>
              ) : (
                <>
                  Hidden on the homepage. <span className="text-muted">{why}</span>
                </>
              )}
            </p>
          ) : null}

          {result ? (
            <p
              role="status"
              className={
                result.ok
                  ? "m-0 mt-3 text-[13px] font-semibold text-ok"
                  : "m-0 mt-3 rounded-field border border-accent bg-accent-soft p-3 text-[13px] text-text"
              }
            >
              {result.message}
            </p>
          ) : null}

          {canEdit ? (
            <Button type="submit" className="mt-4" disabled={pending || !parsed.ok}>
              {pending ? "Saving…" : "Save member count"}
            </Button>
          ) : null}
        </fieldset>
      </form>
    </section>
  );
}
