"use client";

import { useId, useState } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { SuccessMark } from "@/components/ui/Modal";
import { formatPhone } from "@/lib/format";
import { firstName } from "@/lib/schedule";
import { useEnquiry, validateEnquiry } from "@/lib/use-enquiry";

const GOALS = ["Lose fat", "Build muscle", "Rehab / injury", "Sport"] as const;
const TIMES = ["Morning", "Afternoon", "Evening", "Any time"] as const;

/**
 * The free PT consult (Personal training board, note 4): a GymDesk lead with
 * interest "Personal training" and source "Website – PT consult", through the
 * same /api/enquiries route as every other form on the site.
 */
export function PtConsultForm() {
  const { locations, location } = useLocation();
  const { phase, error, errorField, submit } = useEnquiry("other");
  const id = useId();

  const [values, setValues] = useState({
    name: "",
    phone: "",
    locationSlug: location.slug,
    goal: GOALS[0] as string,
    time: TIMES[0] as string,
    company: "",
  });
  const [clientError, setClientError] = useState<string | null>(null);

  const set = (key: keyof typeof values) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const gym = locations.find((l) => l.slug === values.locationSlug) ?? location;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const invalid = validateEnquiry(values);
    if (invalid) {
      setClientError(invalid);
      return;
    }
    setClientError(null);
    await submit({
      name: values.name,
      phone: values.phone,
      locationSlug: values.locationSlug,
      interest: "Personal training",
      message: `Goal: ${values.goal} · Preferred time: ${values.time}`,
      company: values.company,
      leadLabel: "pt-consult",
    });
  }

  if (phase === "done") {
    return (
      <div className="py-4 text-center" role="status">
        <SuccessMark />
        <h3 className="m-0 mb-2.5 font-display text-[28px] font-bold uppercase leading-tight">
          Request sent
        </h3>
        <p className="mx-auto my-0 max-w-[40ch] text-[15px] text-muted">
          Thanks, {firstName(values.name)}. We&rsquo;ve passed this to the {gym.short_name}{" "}
          team. A coach will call you on {formatPhone(values.phone)} to talk through your
          goals.
        </p>
      </div>
    );
  }

  const formError = clientError ?? (errorField ? null : error);

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-3.5">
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
      {locations.length > 1 ? (
        <Select
          id={`${id}-gym`}
          label="Gym"
          value={values.locationSlug}
          onChange={(e) => set("locationSlug")(e.target.value)}
        >
          {locations.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.short_name}
            </option>
          ))}
        </Select>
      ) : null}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <Select
          id={`${id}-goal`}
          label="Goal"
          value={values.goal}
          onChange={(e) => set("goal")(e.target.value)}
        >
          {GOALS.map((goal) => (
            <option key={goal} value={goal}>
              {goal}
            </option>
          ))}
        </Select>
        <Select
          id={`${id}-time`}
          label="Best time to call"
          value={values.time}
          onChange={(e) => set("time")(e.target.value)}
        >
          {TIMES.map((time) => (
            <option key={time} value={time}>
              {time}
            </option>
          ))}
        </Select>
      </div>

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

      <Button type="submit" block disabled={phase === "sending"}>
        {phase === "sending" ? "Sending…" : "Request a call"}
      </Button>
    </form>
  );
}
