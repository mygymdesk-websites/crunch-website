"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import {
  partsOfDay,
  slotsFor,
  trialDays,
  type DayPart,
  type TrialDay,
  type TrialSlot,
} from "@/components/trial/slots";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { SuccessMark } from "@/components/ui/Modal";
import { Chip } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { parseWeekHours } from "@/lib/hours";
import { firstName } from "@/lib/schedule";
import { useEnquiry, validateEnquiry } from "@/lib/use-enquiry";

const GOALS = ["Get fitter", "Lose fat", "Build strength", "Classes"] as const;

const LEGEND = "mb-2 p-0 text-[12px] font-semibold uppercase tracking-[.06em] text-ink";

interface DayOption extends TrialDay {
  /** On-the-hour times when the day's hours are known… */
  slots: TrialSlot[];
  /** …else Morning / Afternoon / Evening. */
  parts: DayPart[];
  /** Anything left to pick. */
  open: boolean;
}

function dayOptions(days: TrialDay[], nowMs: number): DayOption[] {
  return days.map((day) => {
    const slots = day.hours ? slotsFor(day, nowMs) : [];
    const parts = day.hours === undefined ? partsOfDay(day, nowMs) : [];
    const open = day.hours ? slots.some((s) => !s.disabled) : parts.length > 0;
    return { ...day, slots, parts, open };
  });
}

/** "07:00" for a slot, "Evening (17:00–23:00)" for a part of the day. */
function timeLabel(day: DayOption, key: string): string | null {
  const slot = day.slots.find((s) => String(s.minutes) === key && !s.disabled);
  if (slot) return slot.label;
  const part = day.parts.find((p) => p.key === key);
  if (part) return part.range ? `${part.label} (${part.range})` : part.label;
  return null;
}

/**
 * The free-trial booking form (Free trial board, notes 1–3), for links from
 * ads and WhatsApp. It files a GymDesk lead — source "Website – free trial",
 * the chosen branch, the preferred day/time and goal — through the same
 * /api/enquiries route as the pop-up. A trial slot is NOT a GymDesk class, so
 * nothing is reserved: the copy says the desk will confirm, never "booked".
 */
export function FreeTrialForm({
  initialNow,
  requestedClass,
}: {
  /** Server time at render, so both renders draw the same days. */
  initialNow: number;
  /** `?class=` — a class the visitor came from; prefills the goal. */
  requestedClass: string | null;
}) {
  const { locations, location } = useLocation();
  const { phase, error, errorField, submit } = useEnquiry("trial_modal");
  const id = useId();

  const [now, setNow] = useState(initialNow);
  useEffect(() => {
    // Keep "past times today" honest while the tab stays open.
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // Follows the site's selected gym (which a /free-trial?gym=x link switches
  // after navigation) until the visitor picks one here.
  const [pickedGym, setPickedGym] = useState<string | null>(null);
  const gymSlug = pickedGym ?? location.slug;
  const [dayIso, setDayIso] = useState<string | null>(null);
  const [timeKey, setTimeKey] = useState<string | null>(null);
  const [goal, setGoal] = useState<string>(requestedClass ? "Classes" : GOALS[0]);
  const [values, setValues] = useState({ name: "", phone: "", email: "", company: "" });
  const [clientError, setClientError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ when: string; gym: string } | null>(null);

  // Changing gym re-derives every day and slot from that gym's hours; a
  // choice that no longer exists simply falls away.
  const gym = locations.find((l) => l.slug === gymSlug) ?? location;
  const days = dayOptions(trialDays(now, parseWeekHours(gym)), now);
  const day = days.find((d) => d.iso === dayIso && d.open) ?? days.find((d) => d.open) ?? null;
  const time = day && timeKey ? timeLabel(day, timeKey) : null;

  const set = (key: keyof typeof values) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const invalid = validateEnquiry(values);
    if (invalid) {
      setClientError(invalid);
      return;
    }
    // Re-check against the clock now, not the last minute tick.
    const fresh = Date.now();
    const freshDay = day ? dayOptions(trialDays(fresh, parseWeekHours(gym)), fresh).find((d) => d.iso === day.iso) : null;
    const freshTime = freshDay && timeKey ? timeLabel(freshDay, timeKey) : null;
    if (!day || !freshDay || !freshTime) {
      setNow(fresh);
      setClientError(time ? "That time has just passed. Pick another." : "Pick a day and a time.");
      return;
    }
    setClientError(null);

    const when = `${freshDay.long}, ${freshTime}`;
    const ok = await submit({
      name: values.name,
      phone: values.phone,
      email: values.email || undefined,
      interest: "Free trial",
      message: [`Preferred: ${when}`, `Goal: ${goal}`, requestedClass ? `Class: ${requestedClass}` : null]
        .filter(Boolean)
        .join(" · "),
      locationSlug: gym.slug,
      company: values.company,
      leadLabel: requestedClass ? "free-class" : "free-trial",
    });
    if (ok) setSent({ when, gym: gym.short_name });
  }

  if (phase === "done" && sent) {
    return (
      <div role="status" className="py-6 text-center">
        <SuccessMark />
        <h2 className="m-0 mb-2.5 font-display text-[30px] font-bold uppercase leading-tight">
          Request sent
        </h2>
        <p className="mx-auto mb-6 mt-0 max-w-[42ch] text-[15px] text-muted">
          Thanks, {firstName(values.name)}. You asked for {sent.when} at {sent.gym}. We&rsquo;ll
          confirm on WhatsApp, or the front desk will call you.
        </p>
        <ButtonLink href="/classes" variant="outline">
          See the classes
        </ButtonLink>
      </div>
    );
  }

  const formError = clientError ?? (errorField ? null : error);

  return (
    <form onSubmit={onSubmit} noValidate className="relative grid gap-[18px]">
      <h2 className="sr-only">Book your free trial</h2>

      {locations.length > 1 ? (
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className={LEGEND}>Which gym</legend>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(140px,1fr))] gap-2.5">
            {locations.map((option) => {
              const on = option.slug === gym.slug;
              return (
                <button
                  key={option.slug}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPickedGym(option.slug)}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-card border-2 bg-white p-3.5 text-left transition-colors",
                    on ? "border-accent" : "border-card-line hover:border-line-strong",
                  )}
                >
                  <strong className="block">{option.short_name}</strong>
                  <span className="block text-[13px] text-muted">
                    {option.address_line2 ?? option.city}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={LEGEND}>Day</legend>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {days.map((d) => {
            const on = day?.iso === d.iso;
            return (
              <button
                key={d.iso}
                type="button"
                disabled={!d.open}
                aria-pressed={on}
                aria-label={`${d.long}${d.open ? "" : d.hours === null ? ", closed" : ", no times left"}`}
                onClick={() => setDayIso(d.iso)}
                className={cn(
                  "flex min-h-[56px] flex-col items-center justify-center rounded-[14px] border px-1 text-center transition-colors",
                  on
                    ? "border-ink bg-ink text-white"
                    : "border-line-strong bg-white text-ink enabled:cursor-pointer enabled:hover:border-ink",
                  "disabled:cursor-not-allowed disabled:opacity-40",
                )}
              >
                <span className="text-[12px] font-semibold uppercase tracking-[.06em]">{d.chip}</span>
                <span className={cn("text-[12px]", on ? "text-ink-text" : "text-muted")}>
                  {d.open ? d.date : d.hours === null ? "Closed" : d.date}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={LEGEND}>
          Time{day ? <span className="sr-only">, {day.long}</span> : null}
        </legend>
        {day && day.slots.length > 0 ? (
          <div className="grid grid-cols-4 gap-2">
            {day.slots.map((slot) => (
              <Chip
                key={slot.minutes}
                active={timeKey === String(slot.minutes) && !slot.disabled}
                disabled={slot.disabled}
                onClick={() => setTimeKey(String(slot.minutes))}
                className="justify-center disabled:cursor-not-allowed disabled:line-through disabled:opacity-40"
                style={{ minHeight: 44, paddingInline: 8 }}
              >
                {slot.label}
              </Chip>
            ))}
          </div>
        ) : day && day.parts.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {day.parts.map((part) => (
              <Chip
                key={part.key}
                active={timeKey === part.key}
                onClick={() => setTimeKey(part.key)}
                style={{ minHeight: 44, paddingInline: 16 }}
              >
                {part.label}
              </Chip>
            ))}
          </div>
        ) : (
          <p className="m-0 text-[14px] text-muted">
            No trial times this week at {gym.short_name}. Call the desk and we&rsquo;ll fit you in.
          </p>
        )}
        <p className="m-0 mt-2 text-[12px] text-muted">
          Or pick a class:{" "}
          <Link href="/timetable" className="text-ink underline underline-offset-2">
            try a group class instead
          </Link>
        </p>
      </fieldset>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Input
          id={`${id}-name`}
          label="Name"
          autoComplete="name"
          required
          value={values.name}
          onChange={(e) => set("name")(e.target.value)}
          error={errorField === "name" ? error : null}
        />
        <Input
          id={`${id}-phone`}
          label="Mobile"
          placeholder="+91"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          value={values.phone}
          onChange={(e) => set("phone")(e.target.value)}
          error={errorField === "phone" ? error : null}
        />
      </div>
      <Input
        id={`${id}-email`}
        label="Email (optional)"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(e) => set("email")(e.target.value)}
        error={errorField === "email" ? error : null}
      />

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className={LEGEND}>Main goal</legend>
        <div className="flex flex-wrap gap-2">
          {GOALS.map((g) => (
            <Chip
              key={g}
              active={goal === g}
              onClick={() => setGoal(g)}
              style={{ minHeight: 44, paddingInline: 16 }}
            >
              {g}
            </Chip>
          ))}
        </div>
        {requestedClass ? (
          <p className="m-0 mt-2 text-[13px] text-muted">
            Class you asked about: <strong className="text-ink">{requestedClass}</strong>
          </p>
        ) : null}
      </fieldset>

      {/* Honeypot: humans never see or fill it. */}
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={values.company}
        onChange={(e) => set("company")(e.target.value)}
        className="absolute -left-[9999px] h-px w-px opacity-0"
      />

      {formError ? (
        <p className="m-0 text-[13px] font-medium text-danger" role="alert">
          {formError}
        </p>
      ) : null}

      <Button type="submit" block size="lg" disabled={phase === "sending"}>
        {phase === "sending" ? "Sending…" : "Book my free trial"}
      </Button>
      <p className="m-0 text-center text-[12px] text-muted">
        By submitting you agree to be contacted on WhatsApp. See our{" "}
        <Link href="/policies/privacy" className="text-ink underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
