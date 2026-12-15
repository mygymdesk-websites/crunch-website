import { formatMinutes, parseWeekHours } from "@/lib/hours";
import type { MgdClassSession, MgdClassType } from "@/lib/mgd/types";
import { categoryStyle, occurrences, type CategoryStyle } from "@/lib/schedule";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * View helpers shared by the Classes and Timetable pages (and the booking
 * panel). Pure functions — the pages call them on the SERVER, because most of
 * them depend on "now" in IST and must not disagree between server and client
 * render.
 */

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const DAY_FULL = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

// ---------------------------------------------------------------------------
// Categories + filters (the URL keys both pages share)
// ---------------------------------------------------------------------------

/** URL-safe category key: "HIIT" → "hiit". An unset sport is "other". */
export function sportKey(sport: string | null | undefined): string {
  return (
    (sport ?? "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "other"
  );
}

export interface CategoryOption extends CategoryStyle {
  key: string;
}

/** Distinct categories present, alphabetical, each with its tint. */
export function categoryOptions(items: Array<{ sport: string }>): CategoryOption[] {
  const seen = new Map<string, CategoryOption>();
  for (const item of items) {
    const key = sportKey(item.sport);
    if (!seen.has(key)) seen.set(key, { key, ...categoryStyle(item.sport) });
  }
  return [...seen.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/** "Feeling" filter: Chill = intensity 1, Sweaty = intensity 3 (board 03). */
export type Feel = "chill" | "sweaty";

export function parseFeel(value: string | null | undefined): Feel | null {
  return value === "chill" || value === "sweaty" ? value : null;
}

export function matchesFeel(intensity: number, feel: Feel | null): boolean {
  if (!feel) return true;
  return feel === "chill" ? intensity <= 1 : intensity >= 3;
}

/** Timetable "Mornings" / "Evenings" chips. Afternoons sit in neither. */
export type DayPart = "mornings" | "evenings";

export function parseDayPart(value: string | null | undefined): DayPart | null {
  return value === "mornings" || value === "evenings" ? value : null;
}

export function matchesDayPart(startTime: string, part: DayPart | null): boolean {
  if (!part) return true;
  const minutes = minutesOf(startTime);
  return part === "mornings" ? minutes < 12 * 60 : minutes >= 16 * 60;
}

// ---------------------------------------------------------------------------
// Class type ↔ sessions
// ---------------------------------------------------------------------------

function minutesOf(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

/** "08:00–09:00" from a start time and a length. */
export function timeRange(startTime: string, durationMin: number): string {
  const start = minutesOf(startTime);
  if (!durationMin || durationMin <= 0) return formatMinutes(start);
  return `${formatMinutes(start)}–${formatMinutes(start + durationMin)}`;
}

/**
 * Does this timetable row belong to this class type? The weekly template key
 * ends with the class-type id; the name is the fallback.
 */
export function sessionOfType(type: MgdClassType, session: MgdClassSession): boolean {
  if (type.id && session.templateKey?.endsWith(type.id)) return true;
  return session.name.trim().toLowerCase() === type.name.trim().toLowerCase();
}

/** Monday-first order, Sunday last — how a gym week reads. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function dayList(days: Set<number>): string {
  const ordered = WEEK_ORDER.filter((d) => days.has(d));
  // Collapse runs of three or more consecutive days: "Mon–Fri".
  const parts: string[] = [];
  let i = 0;
  while (i < ordered.length) {
    let j = i;
    while (
      j + 1 < ordered.length &&
      WEEK_ORDER.indexOf(ordered[j + 1]) === WEEK_ORDER.indexOf(ordered[j]) + 1
    ) {
      j++;
    }
    if (j - i >= 2) {
      parts.push(`${DAY_SHORT[ordered[i]]}–${DAY_SHORT[ordered[j]]}`);
    } else {
      for (let k = i; k <= j; k++) parts.push(DAY_SHORT[ordered[k]]);
    }
    i = j + 1;
  }
  return parts.join(", ");
}

/**
 * "When" summary for a class card, grouped by start time:
 * ["Mon, Wed, Fri · 08:00", "Tue · 19:00"].
 */
export function whenSummary(sessions: MgdClassSession[]): string[] {
  const byTime = new Map<string, Set<number>>();
  for (const s of sessions) {
    const time = formatMinutes(minutesOf(s.startTime));
    const days = byTime.get(time) ?? new Set<number>();
    days.add(s.dayOfWeek);
    byTime.set(time, days);
  }
  return [...byTime.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([time, days]) => `${dayList(days)} · ${time}`);
}

/** Distinct coach names on these sessions, in first-seen order. */
export function coachNames(sessions: MgdClassSession[]): string[] {
  const names: string[] = [];
  for (const s of sessions) {
    const name = s.instructorName?.trim();
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}

/** The lowest positive non-member price on these rows, or 0 when none. */
export function lowestPrice(items: Array<{ priceNonMember: number }>): number {
  const prices = items.map((i) => i.priceNonMember).filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : 0;
}

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

/** "2026-12-15" → "15 Dec". */
export function dayMonthLabel(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!m) return isoDate;
  return `${Number(m[3])} ${MONTH_SHORT[Number(m[2]) - 1] ?? ""}`.trim();
}

/** "2026-12-15", 2 → "Tue 15 Dec". */
export function dayDateLabel(isoDate: string, dayOfWeek: number): string {
  return `${DAY_SHORT[dayOfWeek] ?? ""} ${dayMonthLabel(isoDate)}`.trim();
}

/** The date of a weekly slot's next occurrence (what a booking books). */
export function nextOccurrenceDate(
  slot: { dayOfWeek: number; startTime: string },
  now: Date = new Date(),
): string | null {
  // `occurrences` only reads the weekday and the start time.
  const [first] = occurrences([slot as unknown as MgdClassSession], { days: 8, now });
  return first?.date ?? null;
}

// ---------------------------------------------------------------------------
// The timetable week
// ---------------------------------------------------------------------------

export interface WeekItem {
  key: string;
  session: MgdClassSession;
  timeRange: string;
}

export interface WeekDay {
  /** ISO date (IST). */
  date: string;
  offset: number;
  dayOfWeek: number;
  dayShort: string;
  dayFull: string;
  /** "15 Dec" */
  dateLabel: string;
  isToday: boolean;
  /** Today had classes, but they have all started. */
  doneToday: boolean;
  /** Second line under "Rest day." — from the gym's hours, or empty. */
  restNote: string;
  items: WeekItem[];
}

/**
 * Seven days starting TODAY in IST — never a past week (the live page showed
 * 07–13 Dec on the 13th). Each weekly slot appears once, on its next real
 * occurrence, which is also the occurrence a booking resolves to.
 */
export function buildWeek(
  sessions: MgdClassSession[],
  location: SiteLocation,
  now: Date = new Date(),
): WeekDay[] {
  const occ = occurrences(sessions, { days: 7, now });
  const hours = parseWeekHours(location);

  // Day 0 … 6 with their dates, including days with nothing on.
  const shifted = new Date(now.getTime() + 330 * 60_000);
  const baseDow = shifted.getUTCDay();

  return Array.from({ length: 7 }, (_, offset): WeekDay => {
    const dayOfWeek = (baseDow + offset) % 7;
    const date = new Date(shifted.getTime() + offset * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const items = occ
      .filter((o) => o.dayOffset === offset)
      .map((o, i) => ({
        key: `${o.session.templateKey}-${o.date}-${i}`,
        session: o.session,
        timeRange: timeRange(o.session.startTime, o.session.durationMin),
      }));

    const span = hours?.[dayOfWeek];
    const restNote =
      span === null
        ? "The gym is closed."
        : span
          ? `Floor open ${formatMinutes(span.open)}–${formatMinutes(span.close)} for solo training.`
          : "";

    return {
      date,
      offset,
      dayOfWeek,
      dayShort: DAY_SHORT[dayOfWeek],
      dayFull: DAY_FULL[dayOfWeek],
      dateLabel: dayMonthLabel(date),
      isToday: offset === 0,
      doneToday:
        offset === 0 && items.length === 0 && sessions.some((s) => s.dayOfWeek === baseDow),
      restNote,
      items,
    };
  });
}
