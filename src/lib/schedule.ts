import { istClock } from "./hours";
import type { DayOfWeek, MgdClassSession, MgdClassType } from "./mgd/types";

/**
 * Class schedule helpers for the V2 templates.
 *
 * MyGymDesk returns a WEEKLY TEMPLATE (one row per weekday + time + class
 * type), not dated occurrences. Every surface in the client's templates — the
 * Up-next ticker, Home "Coming up", the Branch week, the Timetable — wants
 * dated sessions starting from TODAY ("never a past week": the live page
 * showed 07–13 Dec on the 13th). `occurrences()` is the one projection they
 * all share, so the four can never disagree about what "tomorrow 08:00" is.
 *
 * Times are IST throughout (see `istClock`).
 */

// ---------------------------------------------------------------------------
// Test data
// ---------------------------------------------------------------------------

/**
 * Smoke fixtures that live in the production GymDesk tenant ("ZZ TEST —
 * Strength Basics" at ₹5, brand "ZZ Nutrition"). The client's fix list: hide
 * anything prefixed ZZ or flagged as a test on the public site.
 */
export function isTestItem(item: {
  name?: string | null;
  brand?: string | null;
  sku?: string | null;
  description?: string | null;
}): boolean {
  const zz = (v?: string | null) => /^\s*zz\b/i.test(v ?? "");
  return (
    zz(item.name) ||
    zz(item.brand) ||
    zz(item.sku) ||
    /smoke fixture/i.test(item.description ?? "")
  );
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export interface CategoryStyle {
  label: string;
  /** Card / chip tint. */
  bg: string;
  /** Text on the tint (and on white chips). */
  fg: string;
}

/** Colours transcribed from the Classes and Home boards. */
const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  dance: { label: "Dance", bg: "#FFE3D8", fg: "#9A2A0E" },
  hiit: { label: "HIIT", bg: "#FFD6CC", fg: "#8F1D05" },
  yoga: { label: "Yoga", bg: "#E3F1EA", fg: "#14532D" },
  zumba: { label: "Zumba", bg: "#FFF0C7", fg: "#7A4B00" },
};

const FALLBACK_STYLE = { bg: "#ECEFF8", fg: "#2A3560" };

/** `sport` → label + tint. Unknown categories get a neutral tint, never none. */
export function categoryStyle(sport: string | null | undefined): CategoryStyle {
  const key = (sport ?? "").trim().toLowerCase();
  const known = CATEGORY_STYLES[key];
  if (known) return known;
  const label = key
    ? key.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : "Class";
  return { label, ...FALLBACK_STYLE };
}

/** Distinct categories present, in a stable order, for filter chips. */
export function categoriesOf(items: Array<{ sport: string }>): CategoryStyle[] {
  const seen = new Map<string, CategoryStyle>();
  for (const item of items) {
    const key = item.sport.trim().toLowerCase();
    if (!seen.has(key)) seen.set(key, categoryStyle(key));
  }
  return [...seen.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, style]) => style);
}

/** Sweat level from MyGymDesk `intensity` (1 = chill … 3 = sweaty). */
export function sweatLabel(intensity: number): string {
  return intensity >= 3 ? "Sweaty" : intensity <= 1 ? "Chill" : "Steady";
}

// ---------------------------------------------------------------------------
// Occurrences
// ---------------------------------------------------------------------------

export interface Occurrence {
  session: MgdClassSession;
  /** 0 = today, 1 = tomorrow … */
  dayOffset: number;
  dayOfWeek: DayOfWeek;
  /** Minutes after midnight, IST. */
  startMinutes: number;
  /** ISO date (YYYY-MM-DD) in IST. */
  date: string;
}

function minutesOf(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
}

function isoDateIST(now: Date, offsetDays: number): string {
  const shifted = new Date(now.getTime() + 330 * 60_000 + offsetDays * 86_400_000);
  return shifted.toISOString().slice(0, 10);
}

/**
 * Dated sessions from today for `days` days, in start order. Sessions that
 * already started today are dropped.
 */
export function occurrences(
  sessions: MgdClassSession[],
  options: { days?: number; now?: Date } = {},
): Occurrence[] {
  const days = options.days ?? 7;
  const now = options.now ?? new Date();
  const { day: today, minutes: nowMinutes } = istClock(now);
  const out: Occurrence[] = [];
  for (let offset = 0; offset < days; offset++) {
    const dayOfWeek = ((today + offset) % 7) as DayOfWeek;
    const date = isoDateIST(now, offset);
    for (const session of sessions) {
      if (session.dayOfWeek !== dayOfWeek) continue;
      const startMinutes = minutesOf(session.startTime);
      if (offset === 0 && startMinutes <= nowMinutes) continue;
      out.push({ session, dayOffset: offset, dayOfWeek, startMinutes, date });
    }
  }
  return out.sort(
    (a, b) => a.dayOffset - b.dayOffset || a.startMinutes - b.startMinutes,
  );
}

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** "today 19:00", "tomorrow 08:00", "Thu 19:00". */
export function whenLabel(o: Occurrence, options: { capital?: boolean } = {}): string {
  const time = o.session.startTime.slice(0, 5);
  const day =
    o.dayOffset === 0 ? "today" : o.dayOffset === 1 ? "tomorrow" : DAY_SHORT[o.dayOfWeek];
  const text = `${day} ${time}`;
  return options.capital ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

/** "Today", "Tomorrow", "Thu" — the day half of `whenLabel`, capitalised. */
export function dayLabel(o: Pick<Occurrence, "dayOffset" | "dayOfWeek">): string {
  return o.dayOffset === 0 ? "Today" : o.dayOffset === 1 ? "Tomorrow" : DAY_SHORT[o.dayOfWeek];
}

// ---------------------------------------------------------------------------
// Spots
// ---------------------------------------------------------------------------

export type SpotsState = "open" | "low" | "full";

/**
 * Spots left, never "0/10 booked". `spotsBooked` is known to under-report, so
 * "full" is at-or-over capacity, and ≤3 left is the amber state.
 */
export function spots(session: Pick<MgdClassSession, "spotsTotal" | "spotsBooked">): {
  left: number;
  total: number;
  state: SpotsState;
} {
  const total = Math.max(0, session.spotsTotal ?? 0);
  const left = Math.max(0, total - Math.max(0, session.spotsBooked ?? 0));
  const state: SpotsState = left <= 0 ? "full" : left <= 3 ? "low" : "open";
  return { left, total, state };
}

export function spotsText(session: Pick<MgdClassSession, "spotsTotal" | "spotsBooked">): string {
  const s = spots(session);
  if (s.state === "full") return "Full · waitlist";
  if (s.state === "low") return `${s.left} spot${s.left === 1 ? "" : "s"} left`;
  return `${s.left} of ${s.total} spots free`;
}

// ---------------------------------------------------------------------------
// Catalogue helpers
// ---------------------------------------------------------------------------

/** Public class types: test fixtures removed. */
export function publicClassTypes(types: MgdClassType[]): MgdClassType[] {
  return types.filter((t) => !isTestItem(t));
}

/** Public sessions: test fixtures removed. */
export function publicSessions(sessions: MgdClassSession[]): MgdClassSession[] {
  return sessions.filter((s) => !isTestItem(s));
}

/** First name only, for the compact "with Sameer" ticker lines. */
export function firstName(name: string | null | undefined): string {
  return (name ?? "").trim().split(/\s+/)[0] ?? "";
}
