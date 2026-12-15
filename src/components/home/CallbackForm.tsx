"use client";

import { useId, useState, type FormEvent } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Honeypot, Input, Select } from "@/components/ui/Field";
import { SuccessMark } from "@/components/ui/Modal";
import { Chip } from "@/components/ui/Primitives";
import { useEnquiry } from "@/lib/use-enquiry";

const INTERESTS = ["Membership", "Classes", "Personal training"] as const;
type Interest = (typeof INTERESTS)[number];

type FieldErrors = { name?: string; phone?: string };

/** Mirrors the server route's checks so a typo is caught before a round trip. */
function validate(name: string, phone: string): FieldErrors {
  const errors: FieldErrors = {};
  if (name.trim().length < 2) errors.name = "Enter your full name.";
  const digits = phone.replace(/\D/g, "");
  const local = digits.length > 10 ? digits.slice(-10) : digits;
  if (!/^[6-9]\d{9}$/.test(local)) errors.phone = "Enter a valid 10-digit Indian mobile number.";
  return errors;
}

/**
 * Home call-back form (Home board §10): name, mobile, gym, one interest chip.
 * Files a lead through the shared enquiry route (source "appointment_form",
 * GymDesk label "Website – home"), for the gym picked in the form.
 */
export function CallbackForm() {
  const { locations, location } = useLocation();
  const { phase, error, errorField, submit } = useEnquiry("appointment_form");
  const id = useId();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  // null = follow the site-wide gym until the visitor picks one here.
  const [gymSlug, setGymSlug] = useState<string | null>(null);
  const [interest, setInterest] = useState<Interest>("Membership");
  const [errors, setErrors] = useState<FieldErrors>({});

  const slug = gymSlug ?? location.slug;
  const gym = locations.find((l) => l.slug === slug) ?? location;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate(name, phone);
    setErrors(found);
    if (found.name || found.phone) return;
    const company = String(new FormData(event.currentTarget).get("company") ?? "");
    await submit({
      name: name.trim(),
      phone,
      interest,
      locationSlug: gym.slug,
      company,
      leadLabel: "home",
    });
  }

  if (phase === "done") {
    return (
      <div className="py-6 text-center" role="status">
        <SuccessMark />
        <h3 className="mb-2 font-display text-[28px] font-bold uppercase">
          Thanks{name.trim() ? `, ${name.trim().split(/\s+/)[0]}` : ""}.
        </h3>
        <p className="m-0 text-[15px] text-muted">
          Someone from {gym.short_name} will call you within a working day.
        </p>
      </div>
    );
  }

  // Server-side field errors land on their field; anything else shows above
  // the button.
  const nameError = errors.name ?? (errorField === "name" ? error : null);
  const phoneError = errors.phone ?? (errorField === "phone" ? error : null);
  const formError = error && errorField !== "name" && errorField !== "phone" ? error : null;

  return (
    <form onSubmit={onSubmit} noValidate className="relative grid gap-3.5">
      <Input
        id={`${id}-name`}
        label="Your name"
        autoComplete="name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={nameError}
      />
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Input
          id={`${id}-phone`}
          label="Mobile"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+91 XXXXX XXXXX"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={phoneError}
        />
        <Select
          id={`${id}-gym`}
          label="Gym"
          value={slug}
          onChange={(e) => setGymSlug(e.target.value)}
        >
          {locations.map((l) => (
            <option key={l.slug} value={l.slug}>
              {l.short_name}
            </option>
          ))}
        </Select>
      </div>

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-1.5 p-0 text-[12px] font-semibold uppercase tracking-[.06em] text-ink">
          I am interested in
        </legend>
        <div className="flex flex-wrap gap-2">
          {INTERESTS.map((option) => (
            <Chip
              key={option}
              active={interest === option}
              onClick={() => setInterest(option)}
              // Inline, not a class: Chip's base min-h-10 would fight it.
              style={{ minHeight: 44 }}
            >
              {option}
            </Chip>
          ))}
        </div>
      </fieldset>

      <Honeypot />

      {formError ? (
        <p className="m-0 text-[13px] font-medium text-danger" role="alert">
          {formError}
        </p>
      ) : null}

      <Button type="submit" size="lg" block disabled={phase === "sending"}>
        {phase === "sending" ? "Sending…" : "Call me back"}
      </Button>
    </form>
  );
}
