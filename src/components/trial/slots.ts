import { formatMinutes, istClock, type DayHours, type WeekHours } from "@/lib/hours";

/**
 * Free-trial times (Free trial board, note 2): "Trial slots: config per gym
 * (opening hours minus blocked peak times). Not a GymDesk class." There is no
 * per-gym slot config yet, so slots come from the gym's own opening hours —
 * on the hour, from an hour after opening to an hour before closing. Sunday
 * uses Sunday's hours, closed days are disabled, and times that have passed
 * today are disabled.
 *
 * Pure and IST-explicit, so the server render and the browser agree.
 */

const SHORT_DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const SHORT_MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** The minimum notice for a trial today: the desk needs time to confirm. */
export const LEAD_MINUTES = 60;

export interface TrialDay {
  /** YYYY-MM-DD in IST — a stable key. */
  iso: string;
  /** 0 = today. */
  offset: number;
  /** 0 = Sunday. */
  weekday: number;
  /** "Today", "Tomorrow", "Wed". */
  name: string;
  /** Narrow chip label: "Today", then "Wed", "Thu" — "Tomorrow" doesn't fit a 7-up chip. */
  chip: string;
  /** "16 Dec". */
  date: string;
  /** "Tue 16 Dec" — what the desk reads in the lead. */
  long: string;
  /** null = closed, undefined = hours unknown. */
  hours: DayHours | null | undefined;
}

/** The next `count` days from now, in IST. */
export function trialDays(nowMs: number, week: WeekHours | null, count = 7): TrialDay[] {
  return Array.from({ length: count }, (_, offset) => {
    const shifted = new Date(nowMs + 330 * 60_000 + offset * 86_400_000);
    const weekday = shifted.getUTCDay();
    const date = `${shifted.getUTCDate()} ${SHORT_MONTH[shifted.getUTCMonth()]}`;
    return {
      iso: shifted.toISOString().slice(0, 10),
      offset,
      weekday,
      name: offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : SHORT_DAY[weekday],
      chip: offset === 0 ? "Today" : SHORT_DAY[weekday],
      date,
      long: `${SHORT_DAY[weekday]} ${date}`,
      hours: week ? week[weekday] : undefined,
    };
  });
}

/** Minutes after midnight, IST, right now. */
export function nowMinutesIST(nowMs: number): number {
  return istClock(new Date(nowMs)).minutes;
}

/** Wall-clock milliseconds for the server render (kept out of the component body). */
export function currentTimeMs(): number {
  return Date.now();
}

export interface TrialSlot {
  minutes: number;
  label: string;
  disabled: boolean;
}

/** Last minute a trial may start on a day: an hour before closing (overnight → 23:00). */
function lastStart(span: DayHours): number {
  const close = span.close > span.open ? span.close : 24 * 60;
  return close - 60;
}

/** On the hour, from opening + 1 h to closing − 1 h. Past times today are disabled. */
export function slotsFor(day: TrialDay, nowMs: number): TrialSlot[] {
  const span = day.hours;
  if (!span) return [];
  const earliest = day.offset === 0 ? nowMinutesIST(nowMs) + LEAD_MINUTES : -1;
  const out: TrialSlot[] = [];
  const first = Math.ceil((span.open + 60) / 60) * 60;
  for (let m = first; m <= lastStart(span); m += 60) {
    out.push({ minutes: m, label: formatMinutes(m), disabled: m < earliest });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Time of day (the pop-up)
// ---------------------------------------------------------------------------

export const PARTS_OF_DAY = [
  { key: "morning", label: "Morning", from: 0, to: 12 * 60 },
  { key: "afternoon", label: "Afternoon", from: 12 * 60, to: 17 * 60 },
  { key: "evening", label: "Evening", from: 17 * 60, to: 24 * 60 },
] as const;

export interface DayPart {
  key: string;
  label: string;
  /** "05:30–12:00", clipped to the day's opening hours; "" when unknown. */
  range: string;
}

/**
 * Morning / Afternoon / Evening that are open on `day` (clipped to its
 * hours) and not already over today. Unknown hours → all three, no range.
 */
export function partsOfDay(day: TrialDay, nowMs: number): DayPart[] {
  const span = day.hours;
  const earliest = day.offset === 0 ? nowMinutesIST(nowMs) + LEAD_MINUTES : -1;
  if (span === undefined) {
    // Hours unknown: still never offer a part of today that is already over.
    return PARTS_OF_DAY.filter((p) => p.to - 60 >= earliest).map((p) => ({
      key: p.key,
      label: p.label,
      range: "",
    }));
  }
  if (span === null) return [];
  const close = span.close > span.open ? span.close : 24 * 60;
  const out: DayPart[] = [];
  for (const p of PARTS_OF_DAY) {
    const from = Math.max(p.from, span.open);
    const to = Math.min(p.to, close);
    if (to - from < 60 || to - 60 < earliest) continue;
    out.push({ key: p.key, label: p.label, range: `${formatMinutes(from)}–${formatMinutes(to)}` });
  }
  return out;
}
