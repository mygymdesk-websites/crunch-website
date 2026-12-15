"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Honeypot, Input, Select, Textarea } from "@/components/ui/Field";
import { SuccessMark } from "@/components/ui/Modal";
import { Heading } from "@/components/ui/Primitives";
import { isValidEmail, isValidIndianMobile } from "@/lib/format";
import { useEnquiry } from "@/lib/use-enquiry";

/**
 * Contact board, note 1: the message form. Topics become the GymDesk lead's
 * interest; the WhatsApp tick is stored on the lead. The gym defaults to the
 * selected one (and follows the header pill until the visitor picks one
 * here). The Send button is solid and validates on submit — the live one
 * was pale grey and read as disabled.
 */

const TOPICS = [
  "Joining / membership",
  "Free trial",
  "Personal training",
  "Corporate / bulk plans",
  "Something else",
] as const;

/** The eyebrow look, as the card's heading, without the eyebrow's bottom margin. */
const EYEBROW_FLUSH =
  "m-0 font-body text-[12px] font-bold uppercase tracking-[.14em] text-accent-text";

type FieldName = "name" | "phone" | "email" | "message";
type Errors = Partial<Record<FieldName, string>>;

interface Values {
  name: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
  waOk: boolean;
}

const EMPTY: Values = {
  name: "",
  phone: "",
  email: "",
  topic: TOPICS[0],
  message: "",
  waOk: true,
};

function validate(values: Values): Errors {
  const errors: Errors = {};
  if (values.name.trim().length < 2) errors.name = "Enter your full name.";
  if (!isValidIndianMobile(values.phone)) errors.phone = "Enter a 10-digit Indian mobile number.";
  if (values.email.trim() && !isValidEmail(values.email)) errors.email = "Check the email address.";
  if (values.topic === "Something else" && values.message.trim().length < 2) {
    errors.message = "Tell us a little about it.";
  }
  return errors;
}

export function ContactForm() {
  const { locations, location } = useLocation();
  const { phase, error, errorField, submit, reset } = useEnquiry("contact_form");
  const id = useId();

  const [values, setValues] = useState<Values>(EMPTY);
  /** Null until the visitor picks a gym here; until then it follows the pill. */
  const [gymChoice, setGymChoice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  const gym =
    gymChoice && locations.some((l) => l.slug === gymChoice) ? gymChoice : location.slug;
  const sending = phase === "sending";

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((v) => ({ ...v, [key]: value }));
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  /** Client errors first; a server error naming a field shows on that field. */
  const fieldError = (field: FieldName) =>
    errors[field] ?? (errorField === field ? error : null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const found = validate(values);
    setErrors(found);
    const first = (["name", "phone", "email", "message"] as const).find((f) => found[f]);
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }

    await submit({
      name: values.name.trim(),
      phone: values.phone,
      email: values.email.trim() || undefined,
      interest: values.topic,
      message: values.message.trim() || undefined,
      locationSlug: gym,
      whatsappOptIn: values.waOk,
      company: String(new FormData(form).get("company") ?? ""),
      leadLabel: "contact",
    });
  }

  const shell = "rounded-card border border-card-line bg-white p-[clamp(20px,3vw,28px)]";

  if (phase === "done") {
    const gymName = locations.find((l) => l.slug === gym)?.short_name;
    return (
      <div className={shell}>
        {/* Focus moves here so screen readers hear the result. */}
        <div ref={(el) => el?.focus()} tabIndex={-1} className="py-8 text-center outline-none">
          <SuccessMark />
          <Heading as="h2" size="sub" className="mb-2.5">
            Message sent
          </Heading>
          <p className="mx-auto m-0 mb-6 max-w-[42ch] text-[15px] text-muted">
            {gymName ? `The ${gymName} desk` : "The desk"} will reply within one working day
            {values.waOk ? ", on WhatsApp" : ""}.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              reset();
              setValues((v) => ({ ...v, message: "" }));
            }}
          >
            Send another
          </Button>
        </div>
      </div>
    );
  }

  const generalError = error && !errorField ? error : null;

  return (
    <form onSubmit={onSubmit} noValidate className={`${shell} relative grid gap-3.5`}>
      <h2 className={EYEBROW_FLUSH}>Send us a message</h2>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Input
          id={`${id}-name`}
          label="Full name"
          autoComplete="name"
          required
          value={values.name}
          onChange={(e) => set("name", e.target.value)}
          error={fieldError("name")}
        />
        <Input
          id={`${id}-phone`}
          label="Mobile"
          placeholder="+91 XXXXX XXXXX"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          value={values.phone}
          onChange={(e) => set("phone", e.target.value)}
          error={fieldError("phone")}
        />
      </div>

      <Input
        id={`${id}-email`}
        label="Email (optional)"
        type="email"
        autoComplete="email"
        value={values.email}
        onChange={(e) => set("email", e.target.value)}
        error={fieldError("email")}
      />

      <div className="grid gap-3.5 sm:grid-cols-2">
        <Select
          id={`${id}-topic`}
          label="What is this about?"
          value={values.topic}
          onChange={(e) => set("topic", e.target.value)}
        >
          {TOPICS.map((topic) => (
            <option key={topic}>{topic}</option>
          ))}
        </Select>
        <Select
          id={`${id}-gym`}
          label="Gym"
          value={gym}
          onChange={(e) => setGymChoice(e.target.value)}
        >
          {locations.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.short_name}
            </option>
          ))}
        </Select>
      </div>

      <Textarea
        id={`${id}-message`}
        label="Message"
        rows={5}
        value={values.message}
        onChange={(e) => set("message", e.target.value)}
        error={fieldError("message")}
      />

      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-[14px]">
        <input
          type="checkbox"
          checked={values.waOk}
          onChange={(e) => set("waOk", e.target.checked)}
          className="h-[18px] w-[18px] shrink-0 cursor-pointer accent-accent"
        />
        <span>Reply on WhatsApp, usually faster than email</span>
      </label>

      <Honeypot />

      {generalError ? (
        <p className="m-0 rounded-field bg-danger-soft px-3.5 py-2.5 text-[14px] text-danger" role="alert">
          {generalError}
        </p>
      ) : null}

      <Button type="submit" block disabled={sending}>
        {sending ? "Sending…" : "Send message"}
      </Button>

      <p className="m-0 text-center text-[12px] text-muted">
        We reply within one working day. See our{" "}
        <Link href="/policies/privacy" className="text-muted underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
