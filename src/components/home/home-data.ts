import { closesToday, istClock, openStatus, parseWeekHours, type OpenStatus } from "@/lib/hours";
import type { MgdClassSession, MgdPlan } from "@/lib/mgd/types";
import { perMonth, planDays, planLabel } from "@/lib/plans";
import {
  dayLabel,
  firstName,
  occurrences,
  publicSessions,
  spots,
  type Occurrence,
} from "@/lib/schedule";
import { formatINR } from "@/lib/format";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * Pure view-model helpers for the Home page. Everything that depends on "now"
 * is computed here, on the server, in IST — the client never re-derives a
 * time-based string, so server and client renders cannot disagree.
 */

const COUNT_WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** "Two gyms", "Three gyms" — from the number of active locations. */
export function gymsEyebrow(count: number): string {
  const word = COUNT_WORDS[count] ?? String(count);
  return `${word} gym${count === 1 ? "" : "s"}`;
}

export type OpenTone = "open" | "closed";

/** Hero chip / mobile sticker text, or null when today's hours are unknown. */
export function heroStatus(status: OpenStatus | null): { tone: OpenTone; text: string } | null {
  if (!status) return null;
  if (status.open) return { tone: "open", text: `Open now · till ${status.closesAt}` };
  return { tone: "closed", text: `Opens ${status.opensAt}${opensSuffix(status.opensDay)}` };
}

function opensSuffix(day: "today" | "tomorrow" | string): string {
  if (day === "today") return "";
  if (day === "tomorrow") return " tomorrow";
  return ` ${day}`;
}

/** Gym-card hours: "Open till 23:00", or when it next opens. */
export function gymHoursText(location: SiteLocation, now: Date): string | null {
  const week = parseWeekHours(location);
  const status = openStatus(week, now);
  if (status) {
    return status.open
      ? `Open till ${status.closesAt}`
      : `Opens ${status.opensAt}${opensSuffix(status.opensDay)}`;
  }
  const close = closesToday(week, now);
  return close ? `Open till ${close}` : null;
}

/**
 * Every public session on today's weekday for a gym (the whole day, not just
 * what is still to start), so the count stays stable through the day.
 */
export function classesTodayCount(sessions: MgdClassSession[], now: Date): number {
  const today = istClock(now).day;
  return publicSessions(sessions).filter((s) => s.dayOfWeek === today).length;
}

export function classesTodayText(count: number): string | null {
  if (count <= 0) return null;
  return `${count} class${count === 1 ? "" : "es"} today`;
}

/** Next public occurrences for the selected gym, soonest first. */
export function upcoming(sessions: MgdClassSession[], now: Date, limit: number): Occurrence[] {
  return occurrences(publicSessions(sessions), { days: 7, now }).slice(0, limit);
}

/** "Tomorrow · 08:00" (full card) and "Tomorrow 08:00" (compact card). */
export function sessionWhen(o: Occurrence, separator: " · " | " " = " · "): string {
  return `${dayLabel(o)}${separator}${o.session.startTime.slice(0, 5)}`;
}

export interface NextClass {
  title: string;
  line: string;
  tone: "open" | "low" | "full";
}

/** Hero "Next class" card: "HIIT with Rajveer" / "19:00 · 10 spots free". */
export function nextClass(o: Occurrence | undefined): NextClass | null {
  if (!o) return null;
  const coach = firstName(o.session.instructorName);
  const time = o.session.startTime.slice(0, 5);
  const when = o.dayOffset === 0 ? time : `${dayLabel(o)} ${time}`;
  const sp = spots(o.session);
  const spotsPart =
    sp.state === "full"
      ? "Full"
      : sp.state === "low"
        ? `${sp.left} spot${sp.left === 1 ? "" : "s"} left`
        : `${sp.left} spots free`;
  return {
    title: coach ? `${o.session.name} with ${coach}` : o.session.name,
    line: `${when} · ${spotsPart}`,
    tone: sp.state,
  };
}

/** "incl. GST · 30 days" for a month or less, else "incl. GST · ₹4,000 a month". */
export function membershipMeta(plan: MgdPlan): string {
  const days = planDays(plan);
  if (days > 0 && days <= 31) return `incl. GST · ${days} days`;
  return `incl. GST · ${formatINR(perMonth(plan))} a month`;
}

/** "Day pass ₹500 · Weekly ₹2,000 · Fortnight ₹3,000", or null with no passes. */
export function passesLine(passes: MgdPlan[]): string | null {
  if (passes.length === 0) return null;
  return passes.map((p) => `${planLabel(p)} ${formatINR(p.price)}`).join(" · ");
}

/** Lowest price across memberships and passes, for "See plans · from ₹X". */
export function lowestPrice(plans: MgdPlan[]): number | null {
  const prices = plans.map((p) => p.price).filter((n) => n > 0);
  return prices.length ? Math.min(...prices) : null;
}
