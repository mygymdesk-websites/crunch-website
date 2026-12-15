import type { OpeningHoursRow } from "./supabase/types";

/**
 * Opening hours, parsed from what the admin typed.
 *
 * `site_settings.hours` is free text ("Monday – Saturday" / "05:30 – 23:00"),
 * with `hours_summary` as a one-line fallback ("Mon–Sun · 05:30 – 23:00").
 * The client's fix list asks for the one-line hours and the open/closed status
 * to be BUILT FROM the per-day rows, so the two can never disagree again (the
 * live Contact card said "Mon–Sun" while the table below it said Sunday closes
 * at 17:00).
 *
 * Everything here is pure and timezone-explicit: "now" is converted to IST,
 * because that is where both gyms are, wherever the server runs.
 */

/** Minutes after midnight. `close` may be ≤ `open` for an overnight day. */
export interface DayHours {
  open: number;
  close: number;
}

/** Index 0 = Sunday … 6 = Saturday. `null` = closed, `undefined` = unknown. */
export type WeekHours = Array<DayHours | null | undefined>;

const DAY_ALIASES: Record<string, number> = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, weds: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

const SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** "Monday – Saturday", "Mon-Fri", "Sat, Sun", "Daily", "Weekends" → days. */
export function parseDays(label: string): number[] | null {
  const text = label.toLowerCase().replace(/[.:]/g, " ").trim();
  if (!text) return null;
  if (/\b(daily|every ?day|all days|all week|7 days)\b/.test(text)) {
    return [0, 1, 2, 3, 4, 5, 6];
  }
  if (/\bweekdays?\b/.test(text)) return [1, 2, 3, 4, 5];
  if (/\bweekends?\b/.test(text)) return [0, 6];

  const days = new Set<number>();
  for (const part of text.split(/[,&/]|\band\b/)) {
    const range = part.split(/\s*(?:[–—-]|\bto\b)\s*/).map((s) => s.trim()).filter(Boolean);
    if (range.length === 0) continue;
    const ids = range.map((word) => DAY_ALIASES[word.split(/\s+/)[0]]);
    if (ids.some((id) => id === undefined)) return null;
    if (ids.length === 1) {
      days.add(ids[0]);
    } else if (ids.length === 2) {
      // Ranges run Monday-first and may wrap (Fri–Mon).
      let d = ids[0];
      for (let guard = 0; guard < 7; guard++) {
        days.add(d);
        if (d === ids[1]) break;
        d = (d + 1) % 7;
      }
    } else {
      return null;
    }
  }
  return days.size ? [...days].sort((a, b) => a - b) : null;
}

/** "05:30", "5:30 am", "11 pm", "23.00" → minutes after midnight. */
function parseTime(raw: string): number | null {
  const m = /^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/i.exec(raw.trim());
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const mer = m[3]?.toLowerCase().replace(/\./g, "");
  if (mer === "pm" && h < 12) h += 12;
  if (mer === "am" && h === 12) h = 0;
  if (h > 24 || min > 59) return null;
  return h * 60 + min;
}

/** "05:30 – 23:00" → DayHours; "Closed" → null; anything else → undefined. */
export function parseSpan(value: string): DayHours | null | undefined {
  const text = value.trim();
  if (/^closed$/i.test(text)) return null;
  const parts = text.split(/\s*(?:[–—-]|\bto\b)\s*/i).filter(Boolean);
  if (parts.length !== 2) return undefined;
  const open = parseTime(parts[0]);
  const close = parseTime(parts[1]);
  if (open === null || close === null) return undefined;
  return { open, close };
}

function fromRows(rows: Array<{ label: string; value: string }>): WeekHours | null {
  const week: WeekHours = Array(7).fill(undefined);
  let any = false;
  for (const row of rows) {
    const days = parseDays(row.label ?? "");
    const span = parseSpan(row.value ?? "");
    if (!days || span === undefined) continue;
    for (const d of days) week[d] = span;
    any = true;
  }
  return any ? week : null;
}

/**
 * The week, from the per-day rows if they parse, else from the summary line.
 * `null` when neither can be read — callers then show the admin's text as-is
 * and skip the open/closed status rather than guess it.
 */
export function parseWeekHours(location: {
  hours?: OpeningHoursRow[] | null;
  hours_summary?: string | null;
}): WeekHours | null {
  const rows = Array.isArray(location.hours) ? location.hours : [];
  const fromTable = fromRows(rows);
  if (fromTable) return fromTable;

  const summary = location.hours_summary ?? "";
  // "Mon–Sun · 05:30 – 23:00" (the separator is a middle dot or a pipe).
  const [label, value] = summary.split(/\s*[·|]\s*/);
  if (label && value) return fromRows([{ label, value }]);
  return null;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export function formatMinutes(total: number): string {
  const m = ((total % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function spanText(span: DayHours | null | undefined): string {
  if (span === null) return "Closed";
  if (!span) return "";
  return `${formatMinutes(span.open)}–${formatMinutes(span.close)}`;
}

/**
 * One line, Monday first, consecutive equal days grouped:
 * "Mon–Sat 05:30–23:00 · Sun 10:00–17:00". Unknown days are left out.
 */
export function hoursLine(week: WeekHours): string {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const groups: Array<{ from: number; to: number; text: string }> = [];
  for (const d of order) {
    const text = spanText(week[d]);
    if (!text) continue;
    const last = groups.at(-1);
    const prevDay = last ? last.to : -1;
    const adjacent = last && (prevDay + 1) % 7 === d;
    if (last && adjacent && last.text === text) last.to = d;
    else groups.push({ from: d, to: d, text });
  }
  return groups
    .map((g) =>
      g.from === g.to
        ? `${SHORT[g.from]} ${g.text}`
        : `${SHORT[g.from]}–${SHORT[g.to]} ${g.text}`,
    )
    .join(" · ");
}

/** The best one-line hours for a location: built from rows, else the summary. */
export function locationHoursLine(location: {
  hours?: OpeningHoursRow[] | null;
  hours_summary?: string | null;
}): string {
  const week = parseWeekHours(location);
  const line = week ? hoursLine(week) : "";
  return line || (location.hours_summary ?? "").trim();
}

// ---------------------------------------------------------------------------
// Open / closed, in IST
// ---------------------------------------------------------------------------

/** Weekday (0 = Sun) and minutes after midnight, in Asia/Kolkata. */
export function istClock(now: Date = new Date()): { day: number; minutes: number } {
  // IST has no DST: a fixed +05:30 offset is exact.
  const shifted = new Date(now.getTime() + 330 * 60_000);
  return {
    day: shifted.getUTCDay(),
    minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
  };
}

export type OpenStatus =
  | { open: true; closesAt: string }
  | { open: false; opensAt: string; opensDay: "today" | "tomorrow" | string };

function covers(span: DayHours, minutes: number): boolean {
  if (span.close > span.open) return minutes >= span.open && minutes < span.close;
  // Overnight (or 24h when equal).
  return minutes >= span.open || minutes < span.close;
}

/**
 * Open now? `null` when today's hours are unknown — the UI then shows nothing
 * rather than a status it cannot back up.
 */
export function openStatus(week: WeekHours | null, now: Date = new Date()): OpenStatus | null {
  if (!week) return null;
  const { day, minutes } = istClock(now);
  const today = week[day];
  if (today === undefined) return null;

  // Still inside yesterday's overnight span?
  const yesterday = week[(day + 6) % 7];
  if (yesterday && yesterday.close <= yesterday.open && minutes < yesterday.close) {
    return { open: true, closesAt: formatMinutes(yesterday.close) };
  }
  if (today && covers(today, minutes)) {
    return { open: true, closesAt: formatMinutes(today.close) };
  }
  if (today && minutes < today.open) {
    return { open: false, opensAt: formatMinutes(today.open), opensDay: "today" };
  }
  for (let i = 1; i <= 7; i++) {
    const d = (day + i) % 7;
    const span = week[d];
    if (span) {
      return {
        open: false,
        opensAt: formatMinutes(span.open),
        opensDay: i === 1 ? "tomorrow" : SHORT[d],
      };
    }
  }
  return null;
}

/** Today's closing time ("Open till 23:00"), or null when unknown/closed. */
export function closesToday(week: WeekHours | null, now: Date = new Date()): string | null {
  if (!week) return null;
  const span = week[istClock(now).day];
  return span ? formatMinutes(span.close) : null;
}

/** Time-of-day greeting for the hero (early riser / lunch break / evening crew). */
export function greeting(now: Date = new Date()): string {
  const { minutes } = istClock(now);
  const h = minutes / 60;
  if (h < 5) return "Hey there, night owl";
  if (h < 11) return "Hey there, early riser";
  if (h < 16) return "Hey there, lunch-breaker";
  return "Hey there, evening crew";
}
