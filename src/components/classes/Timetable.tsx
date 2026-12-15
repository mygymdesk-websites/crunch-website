"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { BookingModal } from "@/components/classes/BookingModal";
import { useTrialModal } from "@/components/providers/TrialModalProvider";
import { Button } from "@/components/ui/Button";
import { ChevronDownIcon } from "@/components/ui/Icons";
import { Chip, SkeletonBlock } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatDuration, formatINR, formatTime } from "@/lib/format";
import type { MgdClassSession } from "@/lib/mgd/types";
import { categoryStyle, spots } from "@/lib/schedule";

import { setUrlParam, setUrlParams } from "./url-filters";
import {
  matchesDayPart,
  parseDayPart,
  sportKey,
  type CategoryOption,
  type DayPart,
  type WeekDay,
  type WeekItem,
} from "./schedule-view";

/**
 * The week view (Timetable board, 04).
 *
 * `days` is built on the SERVER — seven days from today in IST, each weekly
 * slot on its next real occurrence — so the dates can never disagree between
 * server and client render. This component only filters and lays them out:
 *
 *   ≥1280 px  seven day columns, as drawn;
 *   below     day chips that scroll sideways + one day as a list (the
 *             board's "mobile shows one day at a time").
 *
 * Filters live in the URL (`?type=hiit&coach=Nitin&time=evenings`); the
 * Classes page's "See times" links land here pre-filtered.
 *
 * Booking hands the whole weekly slot to `BookingModal`, which re-resolves
 * the bookable id server-side before quoting — this list is cached for
 * 15 minutes and a slot's id rolls forward as occurrences pass.
 */
export function Timetable({
  days,
  categories,
  coaches,
}: {
  days: WeekDay[];
  categories: CategoryOption[];
  coaches: string[];
}) {
  const params = useSearchParams();
  const typeParam = params.get("type");
  const coachParam = params.get("coach");
  const type = categories.some((c) => c.key === typeParam) ? typeParam : null;
  const coach = coachParam && coaches.includes(coachParam) ? coachParam : null;
  const part = parseDayPart(params.get("time"));
  const filtering = Boolean(type || coach || part);

  const [booking, setBooking] = useState<MgdClassSession | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  const matches = (s: MgdClassSession) =>
    (!type || sportKey(s.sport) === type) &&
    (!coach || s.instructorName?.trim() === coach) &&
    matchesDayPart(s.startTime, part);

  const shownByDay = days.map((d) => d.items.filter((i) => matches(i.session)));
  const total = days.reduce((n, d) => n + d.items.length, 0);
  const shown = shownByDay.reduce((n, items) => n + items.length, 0);

  // Mobile: the visitor's pick, else the first day with something on.
  const firstWithClasses = shownByDay.findIndex((items) => items.length > 0);
  const selected = picked ?? (firstWithClasses >= 0 ? firstWithClasses : 0);

  const clearAll = () => setUrlParams({ type: null, coach: null, time: null });
  const setPart = (next: DayPart) => setUrlParam("time", part === next ? null : next);

  return (
    <>
      {/* ------------------------------------------------------------ filters */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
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
        <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
          <div role="group" aria-label="Time of day" className="flex flex-wrap gap-2">
            <Chip active={part === "mornings"} onClick={() => setPart("mornings")}>
              Mornings
            </Chip>
            <Chip active={part === "evenings"} onClick={() => setPart("evenings")}>
              Evenings
            </Chip>
          </div>
          {coaches.length > 1 ? (
            <label className="relative inline-flex">
              <span className="sr-only">Coach</span>
              <select
                value={coach ?? ""}
                onChange={(e) => setUrlParam("coach", e.target.value || null)}
                className={cn(
                  "min-h-10 cursor-pointer appearance-none rounded-pill border pl-3.5 pr-9 text-[12px] font-semibold uppercase tracking-[.08em] transition-colors",
                  coach
                    ? "border-ink bg-ink text-white"
                    : "border-line-strong bg-white text-ink hover:border-ink",
                )}
              >
                <option value="">Any coach</option>
                {coaches.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDownIcon
                size={12}
                className={cn(
                  "pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2",
                  coach ? "text-white" : "text-ink",
                )}
              />
            </label>
          ) : null}
        </div>
      </div>

      <p className="m-0 mb-4 mt-7 flex flex-wrap items-center gap-x-3 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text">
        <span aria-live="polite">
          {filtering ? `${shown} of ${total}` : total} class{(filtering ? shown : total) === 1 ? "" : "es"} in the
          next 7 days
        </span>
        {filtering ? (
          <button
            type="button"
            onClick={clearAll}
            className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[12px] font-bold uppercase tracking-[.1em] text-ink underline underline-offset-4"
          >
            Clear filters
          </button>
        ) : null}
      </p>

      {filtering && shown === 0 ? (
        <div className="rounded-card border-2 border-dashed border-cream-line px-6 py-12 text-center">
          <p className="m-0 font-display text-[24px] font-bold uppercase">No classes match those filters</p>
          <p className="mx-auto mb-5 mt-2 max-w-[44ch] text-[15px] text-muted">
            Nothing on in the next seven days fits that mix. Try fewer filters.
          </p>
          <Button variant="outline" onClick={clearAll}>
            Show the whole week
          </Button>
        </div>
      ) : (
        <>
          {/* -------------------------------------------- desktop: 7 columns */}
          <div className="hidden grid-cols-7 gap-3 xl:grid">
            {days.map((day, i) => (
              <section key={day.date} aria-labelledby={`tt-day-${day.date}`} className="flex min-w-0 flex-col gap-2.5">
                <div
                  className={cn(
                    "rounded-[14px] p-2.5 text-center",
                    day.isToday ? "bg-ink text-white" : "bg-cream",
                  )}
                >
                  <h2 id={`tt-day-${day.date}`} className="m-0 font-display text-[18px] font-bold uppercase leading-tight">
                    <span aria-hidden="true">{day.dayShort}</span>
                    <span className="sr-only">
                      {day.isToday ? "Today, " : ""}
                      {day.dayFull} {day.dateLabel}
                    </span>
                  </h2>
                  <p className="m-0 text-[12px]" aria-hidden="true">
                    {day.dateLabel}
                    {shownByDay[i].length
                      ? ` · ${shownByDay[i].length} class${shownByDay[i].length === 1 ? "" : "es"}`
                      : ""}
                  </p>
                </div>
                {shownByDay[i].length ? (
                  shownByDay[i].map((item) => (
                    <SlotCard key={item.key} item={item} day={day} onBook={setBooking} />
                  ))
                ) : (
                  <EmptyDay day={day} filtered={day.items.length > 0} />
                )}
              </section>
            ))}
          </div>

          {/* ------------------------------------- below 1280: chips + list */}
          <div className="xl:hidden">
            <div
              className="no-scrollbar -mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8"
              aria-label="Pick a day"
              role="group"
            >
              {days.map((day, i) => {
                const n = shownByDay[i].length;
                const active = i === selected;
                return (
                  <button
                    key={day.date}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPicked(i)}
                    className={cn(
                      "flex min-h-[68px] min-w-[78px] shrink-0 cursor-pointer snap-start flex-col items-center justify-center rounded-[14px] border px-3 py-2 text-center transition-colors",
                      active ? "border-ink bg-ink text-white" : "border-cream-line bg-cream text-ink hover:border-ink",
                    )}
                  >
                    <span className="font-display text-[17px] font-bold uppercase leading-tight">
                      {day.isToday ? "Today" : day.dayShort}
                    </span>
                    <span className="text-[12px]">{day.dateLabel}</span>
                    <span className={cn("text-[11px] font-semibold", active ? "text-ink-text" : "text-muted")}>
                      {n
                        ? `${n} class${n === 1 ? "" : "es"}`
                        : day.items.length
                          ? "No match"
                          : day.doneToday
                            ? "Done"
                            : "Rest day"}
                    </span>
                  </button>
                );
              })}
            </div>

            <DayList
              day={days[selected]}
              items={shownByDay[selected] ?? []}
              onBook={setBooking}
            />
          </div>
        </>
      )}

      <BookingModal session={booking} open={booking !== null} onClose={() => setBooking(null)} />
    </>
  );
}

// ---------------------------------------------------------------------------

function SpotsLabel({ session, small = false }: { session: MgdClassSession; small?: boolean }) {
  const sp = spots(session);
  const tone =
    sp.state === "full"
      ? "border-[#FFB8A6] text-danger"
      : sp.state === "low"
        ? "border-[#F2C27A] text-warn"
        : "border-ok-line text-ok";
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center whitespace-nowrap rounded-pill border bg-white font-bold",
        small ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-[12px]",
        tone,
      )}
    >
      {sp.state === "full"
        ? "Full"
        : sp.state === "low"
          ? `${sp.left} spot${sp.left === 1 ? "" : "s"} left`
          : `${sp.left} of ${sp.total} spots free`}
    </span>
  );
}

/**
 * "Save my spot", or the honest alternative: a full class says "Full" (the
 * Website API has no waitlist call), and an unpriced class — which the quote
 * would refuse — routes to the enquiry pop-up instead of a dead-end form.
 */
function BookAction({
  session,
  when,
  onBook,
  compact = false,
}: {
  session: MgdClassSession;
  when: string;
  onBook: (s: MgdClassSession) => void;
  compact?: boolean;
}) {
  const { openTrial } = useTrialModal();
  const full = spots(session).state === "full";
  const unpriced = session.priceNonMember <= 0;
  const size = compact ? "sm" : "md";

  const button = full ? (
    <Button variant="outline" size={size} block={compact} disabled aria-label={`${session.name}, ${when}: full`}>
      Full
    </Button>
  ) : unpriced ? (
    <Button
      variant="outline"
      size={size}
      block={compact}
      onClick={() => openTrial(session.name)}
      aria-label={`Ask about ${session.name}, ${when}`}
    >
      Enquire
    </Button>
  ) : (
    <Button
      variant="ink"
      size={size}
      block={compact}
      onClick={() => onBook(session)}
      aria-label={`Save my spot in ${session.name}, ${when}`}
    >
      Save my spot
    </Button>
  );

  // Compact buttons are 36 px; the stretch wrapper keeps the target at 44.
  return compact ? <div className="flex min-h-11">{button}</div> : button;
}

function SlotCard({
  item,
  day,
  onBook,
}: {
  item: WeekItem;
  day: WeekDay;
  onBook: (s: MgdClassSession) => void;
}) {
  const s = item.session;
  const style = categoryStyle(s.sport);
  const when = `${day.dayShort} ${day.dateLabel} ${formatTime(s.startTime)}`;
  const meta = [s.instructorName, formatDuration(s.durationMin)].filter(Boolean).join(" · ");
  return (
    <article className="flex flex-col gap-2 rounded-[16px] p-3" style={{ background: style.bg }}>
      <div>
        <p className="m-0 font-mono text-[12px] font-semibold" style={{ color: style.fg }}>
          {item.timeRange}
        </p>
        <h3 className="m-0 mt-1 text-[15px] font-bold leading-snug">{s.name}</h3>
        {meta ? <p className="m-0 mt-0.5 text-[12px] text-muted">{meta}</p> : null}
      </div>
      <SpotsLabel session={s} small />
      <BookAction session={s} when={when} onBook={onBook} compact />
    </article>
  );
}

function EmptyDay({ day, filtered }: { day: WeekDay; filtered: boolean }) {
  return (
    <div className="rounded-[16px] border-2 border-dashed border-cream-line p-4 text-center text-[13px] text-muted">
      {filtered ? (
        "No matching classes."
      ) : day.doneToday ? (
        <>
          That&rsquo;s it for today.
          <br />
          Today&rsquo;s classes have started.
        </>
      ) : (
        <>
          Rest day.
          {day.restNote ? (
            <>
              <br />
              {day.restNote}
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

function DayList({
  day,
  items,
  onBook,
}: {
  day: WeekDay;
  items: WeekItem[];
  onBook: (s: MgdClassSession) => void;
}) {
  return (
    <section aria-labelledby="tt-day-list" className="mt-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink pb-3">
        <h2 id="tt-day-list" className="m-0 font-display text-[24px] font-bold uppercase leading-tight">
          {day.isToday ? "Today" : day.dayFull} {day.dateLabel}
        </h2>
        {items.length ? (
          <span className="text-[13px] text-muted">
            {items.length} class{items.length === 1 ? "" : "es"}
          </span>
        ) : null}
      </div>

      {items.length ? (
        items.map((item) => {
          const s = item.session;
          const style = categoryStyle(s.sport);
          const when = `${day.dayShort} ${day.dateLabel} ${formatTime(s.startTime)}`;
          const meta = [
            s.instructorName ? `with ${s.instructorName}` : null,
            s.priceNonMember > 0 ? `${formatINR(s.priceNonMember)} drop-in` : null,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <article
              key={item.key}
              className="grid grid-cols-[64px_minmax(0,1fr)] gap-x-4 gap-y-3 border-b border-line py-4 sm:grid-cols-[90px_minmax(0,1fr)_auto_auto] sm:items-center sm:gap-x-5"
            >
              <div>
                <p className="m-0 font-display text-[24px] font-bold leading-none sm:text-[26px]">
                  {formatTime(s.startTime)}
                </p>
                <p className="m-0 mt-1 text-[12px] text-muted">{formatDuration(s.durationMin)}</p>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="m-0 text-[16px] font-bold">{s.name}</h3>
                  <span
                    className="inline-flex items-center rounded-pill px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[.08em]"
                    style={{ background: style.bg, color: style.fg }}
                  >
                    {style.label}
                  </span>
                </div>
                {meta ? <p className="m-0 mt-1 text-[13px] text-muted">{meta}</p> : null}
              </div>
              <div className="col-start-2 flex flex-wrap items-center justify-between gap-3 sm:contents">
                <SpotsLabel session={s} />
                <BookAction session={s} when={when} onBook={onBook} />
              </div>
            </article>
          );
        })
      ) : (
        <div className="mt-4">
          <EmptyDay day={day} filtered={day.items.length > 0} />
        </div>
      )}
    </section>
  );
}

/** Loading state — seven shimmering day columns (day chips on mobile). */
export function TimetableSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <SkeletonBlock key={i} className="h-10 w-20 rounded-pill" />
        ))}
      </div>
      <SkeletonBlock className="mt-7 h-3.5 w-52 rounded-pill" />
      <div className="mt-4 hidden grid-cols-7 gap-3 xl:grid">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="grid content-start gap-2.5">
            <SkeletonBlock className="h-14 rounded-[14px]" />
            <SkeletonBlock className="h-40 rounded-[16px]" />
            <SkeletonBlock className="h-40 rounded-[16px]" />
          </div>
        ))}
      </div>
      <div className="mt-4 xl:hidden">
        <div className="flex gap-2 overflow-hidden">
          {Array.from({ length: 5 }, (_, i) => (
            <SkeletonBlock key={i} className="h-[68px] w-[78px] shrink-0 rounded-[14px]" />
          ))}
        </div>
        <SkeletonBlock className="mt-5 h-8 w-48" />
        {Array.from({ length: 3 }, (_, i) => (
          <SkeletonBlock key={i} className="mt-4 h-20 w-full" />
        ))}
      </div>
    </div>
  );
}
