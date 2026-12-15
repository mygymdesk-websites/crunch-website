"use client";

import { useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { Chip, SkeletonBlock } from "@/components/ui/Primitives";
import type { MgdClassType } from "@/lib/mgd/types";

import { ClassCard } from "./ClassCard";
import { setUrlParam, setUrlParams } from "./url-filters";
import {
  matchesFeel,
  parseFeel,
  sportKey,
  type CategoryOption,
  type Feel,
} from "./schedule-view";

export interface CatalogEntry {
  classType: MgdClassType;
  when: string[];
  coaches: string[];
  dropIn: number;
}

/**
 * The filter bar + class cards (Classes board §1–2).
 *
 * Filters live in the URL (`?type=hiit&feel=sweaty`), so a filtered view can
 * be shared and survives a reload. The URL is the only state: chips write it
 * with `history.replaceState`, which Next keeps in sync with
 * `useSearchParams`, and the server render reads the same params — no flash
 * of the unfiltered list.
 */
export function ClassCatalog({
  entries,
  categories,
  locationShortName,
}: {
  entries: CatalogEntry[];
  categories: CategoryOption[];
  locationShortName: string;
}) {
  const params = useSearchParams();
  const typeParam = params.get("type");
  const type = categories.some((c) => c.key === typeParam) ? typeParam : null;
  const feel = parseFeel(params.get("feel"));

  const visible = entries.filter(
    (e) =>
      (!type || sportKey(e.classType.sport) === type) &&
      matchesFeel(e.classType.intensity, feel),
  );

  const setFeel = (next: Feel) => setUrlParam("feel", feel === next ? null : next);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[28px] border border-card-line bg-white px-4 py-3 lg:rounded-pill">
        <div role="group" aria-label="Class type" className="flex flex-wrap gap-2">
          <Chip active={!type} onClick={() => setUrlParam("type", null)}>
            All
          </Chip>
          {categories.map((c) => (
            <Chip
              key={c.key}
              active={type === c.key}
              tint={{ bg: c.bg, fg: c.fg }}
              onClick={() => setUrlParam("type", type === c.key ? null : c.key)}
            >
              {c.label}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Feeling" className="flex flex-wrap items-center gap-2">
          <span aria-hidden="true" className="text-[13px] text-muted">
            Feeling
          </span>
          <Chip active={feel === "chill"} onClick={() => setFeel("chill")}>
            Chill
          </Chip>
          <Chip active={feel === "sweaty"} onClick={() => setFeel("sweaty")}>
            Sweaty
          </Chip>
        </div>
      </div>

      <h2
        className="m-0 mb-4 mt-8 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text"
        aria-live="polite"
      >
        {visible.length} class type{visible.length === 1 ? "" : "s"} at {locationShortName}
      </h2>

      {visible.length ? (
        <div className="grid gap-6 lg:grid-cols-2">
          {visible.map((e) => (
            <ClassCard
              key={e.classType.id}
              classType={e.classType}
              when={e.when}
              coaches={e.coaches}
              dropIn={e.dropIn}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-card border-2 border-dashed border-cream-line px-6 py-12 text-center">
          <p className="m-0 font-display text-[24px] font-bold uppercase">Nothing matches that filter</p>
          <p className="mx-auto mb-5 mt-2 max-w-[44ch] text-[15px] text-muted">
            Try another class type or feeling, or see everything on at {locationShortName}.
          </p>
          <Button
            variant="outline"
            onClick={() => setUrlParams({ type: null, feel: null })}
          >
            Show all classes
          </Button>
        </div>
      )}
    </>
  );
}

/** Loading state: the filter pill and four card shells. */
export function ClassCatalogSkeleton() {
  return (
    <div aria-hidden="true">
      <SkeletonBlock className="h-16 w-full rounded-pill" />
      <SkeletonBlock className="mt-8 h-3.5 w-48 rounded-pill" />
      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-card border border-card-line">
            <SkeletonBlock className="h-[220px] rounded-none" />
            <div className="grid gap-3 p-[22px]">
              <SkeletonBlock className="h-4 w-4/5" />
              <SkeletonBlock className="h-14 w-full" />
              <SkeletonBlock className="h-11 w-full rounded-pill" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
