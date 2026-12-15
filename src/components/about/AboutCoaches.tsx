"use client";

import { useState } from "react";

import { SNAP_ITEM, SNAP_ROW } from "@/components/places/layout";
import { CoachCard } from "@/components/shared/CoachCard";
import { Chip, SectionHeader } from "@/components/ui/Primitives";
import type { Trainer } from "@/lib/trainers";

/**
 * "Coaches on the floor" (About board, note 3): every published coach, with
 * gym filter chips (All + each gym). The card shows the role under the name
 * ("Physiotherapist · New Delhi") — the live cards showed only the gym. A
 * coach with no gym set appears under every gym.
 */
export function AboutCoaches({
  trainers,
  gyms,
}: {
  trainers: Trainer[];
  gyms: Array<{ id: string; short_name: string }>;
}) {
  const [gym, setGym] = useState<string>("all");
  const nameFor = (id: string | null) => (id ? (gyms.find((g) => g.id === id)?.short_name ?? null) : null);
  const shown =
    gym === "all"
      ? trainers
      : trainers.filter((t) => t.location_id === gym || t.location_id === null);
  const gymLabel = gyms.find((g) => g.id === gym)?.short_name;

  return (
    <>
      <SectionHeader
        eyebrow="The team"
        title="Coaches on the floor"
        aside={
          gyms.length > 1 ? (
            <div role="group" aria-label="Show coaches at" className="flex flex-wrap gap-2">
              <Chip active={gym === "all"} onClick={() => setGym("all")}>
                All
              </Chip>
              {gyms.map((g) => (
                <Chip key={g.id} active={gym === g.id} onClick={() => setGym(g.id)}>
                  {g.short_name}
                </Chip>
              ))}
            </div>
          ) : null
        }
      />
      <p className="-mt-3 mb-6 text-[15px] text-muted">
        Certified, full-time, and on shift — not commission staff passing through.
      </p>

      <p className="sr-only" aria-live="polite">
        {gym === "all"
          ? `Showing all ${shown.length} coaches`
          : `Showing ${shown.length} coach${shown.length === 1 ? "" : "es"} at ${gymLabel}`}
      </p>

      {shown.length ? (
        <div className={`${SNAP_ROW} sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-6`}>
          {shown.map((coach) => (
            <div key={coach.id} className={SNAP_ITEM}>
              <CoachCard
                coach={coach}
                gymName={gyms.length > 1 ? nameFor(coach.location_id) : null}
                className="h-full"
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="m-0 rounded-card border border-card-line bg-cream px-5 py-6 text-[15px]">
          No coach profiles for {gymLabel} yet.
        </p>
      )}
    </>
  );
}
