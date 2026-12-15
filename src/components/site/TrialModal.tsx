"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { useTrialModal } from "@/components/providers/TrialModalProvider";
import { partsOfDay, trialDays } from "@/components/trial/slots";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Modal, Spinner, SuccessMark } from "@/components/ui/Modal";
import { parseWeekHours } from "@/lib/hours";
import { useEnquiry, validateEnquiry } from "@/lib/use-enquiry";

const INTERESTS = ["Gym membership", "Group classes", "Personal training"] as const;

/**
 * `openTrial(interest?)` is called with nothing, with one of the interests,
 * or with a class name from a class card / timetable row ("HIIT"). A class
 * name selects "Group classes" and travels with the lead as the class.
 */
function seedInterest(preset: string | null): { interest: string; className: string | null } {
  const value = preset?.trim();
  if (!value) return { interest: INTERESTS[0], className: null };
  const hit = INTERESTS.find((i) => i.toLowerCase() === value.toLowerCase());
  if (hit) return { interest: hit, className: null };
  if (/personal training|\bpt\b/i.test(value)) return { interest: "Personal training", className: null };
  if (/membership/i.test(value)) return { interest: "Gym membership", className: null };
  return { interest: "Group classes", className: value };
}

/**
 * The global free-trial pop-up (Free trial board, note 4), opened by
 * `useTrialModal().openTrial()` from class cards, the timetable, the contact
 * sidebar and the home page. Same lead call as the full /free-trial page.
 *
 * Changes the board asks for vs the live pop-up: a preferred day and time of
 * day (so the desk need not call just to find a slot), short gym names (the
 * live select cut off "Crunch Fitness, Vasant K"), and a solid, active-looking
 * Book button (the live one was pale grey).
 */
export function TrialModal() {
  const { isOpen, presetInterest, closeTrial } = useTrialModal();
  const { location } = useLocation();
  const headingId = useId();

  return (
    <Modal open={isOpen} onClose={closeTrial} labelledBy={headingId} maxWidth={560} variant="center">
      {/*
        Remounted per opening: the key re-seeds the form from the visitor's
        current gym and whichever class they clicked through from, without an
        effect that writes state on open.
      */}
      <TrialForm
        key={`${location.slug}:${presetInterest ?? ""}`}
        headingId={headingId}
        presetInterest={presetInterest}
        onClose={closeTrial}
      />
    </Modal>
  );
}

function TrialForm({
  headingId,
  presetInterest,
  onClose,
}: {
  headingId: string;
  presetInterest: string | null;
  onClose: () => void;
}) {
  const { locations, location } = useLocation();
  const { phase, error, errorField, submit } = useEnquiry("trial_modal");
  const fieldId = useId();

  // The form mounts only when the dialog opens, so "now" is the opening time.
  const [now] = useState(() => Date.now());
  const [seed] = useState(() => seedInterest(presetInterest));

  const [values, setValues] = useState({
    name: "",
    phone: "",
    email: "",
    interest: seed.interest,
    locationSlug: location.slug,
    dayIso: "",
    part: "",
    message: "",
    company: "",
  });
  const [clientError, setClientError] = useState<string | null>(null);

  const set = (key: keyof typeof values) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  // Days and parts of the day come from the CHOSEN gym's hours: closed days
  // drop out, and today keeps only what is not over yet.
  const gym = locations.find((l) => l.slug === values.locationSlug) ?? location;
  const days = trialDays(now, parseWeekHours(gym))
    .map((day) => ({ day, parts: partsOfDay(day, now) }))
    .filter((d) => d.parts.length > 0);
  const chosen = days.find((d) => d.day.iso === values.dayIso) ?? days[0] ?? null;
  const parts = chosen?.parts ?? [];
  const part =
    parts.find((p) => p.key === values.part) ??
    parts.find((p) => p.key === "evening") ??
    parts[0] ??
    null;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const invalid = validateEnquiry(values);
    if (invalid) {
      setClientError(invalid);
      return;
    }
    setClientError(null);
    const preferred =
      chosen && part
        ? `Preferred: ${chosen.day.long} · ${part.label}${part.range ? ` (${part.range})` : ""}`
        : null;
    await submit({
      name: values.name,
      phone: values.phone,
      email: values.email || undefined,
      interest: "Free trial",
      message: [
        preferred,
        `Interested in: ${values.interest}`,
        seed.className ? `Class: ${seed.className}` : null,
        values.message.trim() || null,
      ]
        .filter(Boolean)
        .join(" · "),
      locationSlug: gym.slug,
      company: values.company,
      leadLabel: seed.className ? "free-class" : "free-trial",
    });
  }

  if (phase === "done") {
    return (
      <div className="py-[26px] text-center" role="status">
        <SuccessMark />
        <h2 id={headingId} className="m-0 mb-2.5 font-display text-[30px] font-bold uppercase leading-tight">
          Request sent
        </h2>
        <p className="mx-auto mb-6 mt-0 max-w-[40ch] text-[15px] text-muted">
          {chosen && part ? `You asked for ${chosen.day.long}, ${part.label.toLowerCase()}, at ${gym.short_name}. ` : ""}
          We&rsquo;ll confirm on WhatsApp, or the front desk will call you.
        </p>
        <Button onClick={onClose}>Done</Button>
      </div>
    );
  }

  if (phase === "sending") {
    return (
      <>
        <h2 id={headingId} className="sr-only">
          Sending your free-trial request
        </h2>
        <Spinner label="Sending…" />
      </>
    );
  }

  const formError = clientError ?? (errorField ? null : error);

  return (
    <form onSubmit={onSubmit} noValidate className="relative">
      <p className="m-0 mb-2.5 text-[12px] font-bold uppercase tracking-[.14em] text-accent-text">
        Free trial
      </p>
      <h2
        id={headingId}
        className="m-0 pr-12 font-display text-[clamp(28px,4vw,34px)] font-bold uppercase leading-[1.02] tracking-[.01em]"
      >
        Book your session
      </h2>
      <p className="m-0 mb-[18px] mt-1.5 text-muted">
        One session, no charge. We&rsquo;ll confirm on WhatsApp.
        {seed.className ? (
          <>
            {" "}
            Class: <strong className="text-ink">{seed.className}</strong>.
          </>
        ) : null}
      </p>

      <div className="grid gap-3">
        <Input
          id={`${fieldId}-name`}
          label="Full name"
          autoComplete="name"
          required
          value={values.name}
          onChange={(e) => set("name")(e.target.value)}
          error={errorField === "name" ? error : null}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            id={`${fieldId}-phone`}
            label="Mobile"
            placeholder="+91 XXXXX XXXXX"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            value={values.phone}
            onChange={(e) => set("phone")(e.target.value)}
            error={errorField === "phone" ? error : null}
          />
          <Input
            id={`${fieldId}-email`}
            label="Email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => set("email")(e.target.value)}
            error={errorField === "email" ? error : null}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            id={`${fieldId}-interest`}
            label="Interested in"
            value={values.interest}
            onChange={(e) => set("interest")(e.target.value)}
          >
            {INTERESTS.map((interest) => (
              <option key={interest} value={interest}>
                {interest}
              </option>
            ))}
          </Select>
          <Select
            id={`${fieldId}-gym`}
            label="Gym"
            value={gym.slug}
            onChange={(e) => set("locationSlug")(e.target.value)}
          >
            {locations.map((option) => (
              <option key={option.slug} value={option.slug}>
                {option.short_name}
              </option>
            ))}
          </Select>
        </div>

        {chosen && part ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              id={`${fieldId}-day`}
              label="Preferred day"
              value={chosen.day.iso}
              onChange={(e) => set("dayIso")(e.target.value)}
            >
              {days.map(({ day }) => (
                <option key={day.iso} value={day.iso}>
                  {day.offset < 2 ? `${day.name}, ${day.long}` : day.long}
                </option>
              ))}
            </Select>
            <Select
              id={`${fieldId}-part`}
              label="Time of day"
              value={part.key}
              onChange={(e) => set("part")(e.target.value)}
            >
              {parts.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.range ? `${p.label} (${p.range})` : p.label}
                </option>
              ))}
            </Select>
          </div>
        ) : null}

        <Textarea
          id={`${fieldId}-message`}
          label="Anything we should know? (optional)"
          rows={3}
          value={values.message}
          onChange={(e) => set("message")(e.target.value)}
        />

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

        <Button type="submit" block>
          Book free trial
        </Button>

        <p className="m-0 text-center text-[12px] text-muted">
          By submitting you agree to be contacted on WhatsApp. See our{" "}
          <Link href="/policies/privacy" className="text-ink underline underline-offset-2" onClick={onClose}>
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </form>
  );
}
