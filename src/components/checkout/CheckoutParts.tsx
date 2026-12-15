import Link from "next/link";
import type { ReactNode } from "react";

import { Button, ButtonAnchor } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { PhoneIcon } from "@/components/ui/Icons";
import { Eyebrow } from "@/components/ui/Primitives";
import { formatPhone, isValidEmail, isValidIndianMobile } from "@/lib/format";
import { telLink, whatsappLink } from "@/lib/location-format";
import type { SiteLocation } from "@/lib/supabase/types";

import { CheckoutSteps, type CheckoutStep } from "./CheckoutSteps";

/**
 * The pieces every checkout flow shares, transcribed from the Checkout board
 * (05): panel header + stepper, the details fields, the order summary, GST
 * shown as INCLUDED in the price, the guidelines checkbox, the "pay at the
 * desk" state while online payment is off, and the TEST MODE ribbon.
 *
 * Presentation only. Each flow keeps its own API calls and phases.
 */

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

/** Prices are GST-inclusive site-wide; the board itemises 18 % inside them. */
export const GST_RATE = 0.18;

/** The GST already inside a GST-inclusive total: ₹500 → ₹76.27. */
export function gstIncluded(total: number): number {
  return Math.round((total - total / (1 + GST_RATE)) * 100) / 100;
}

const INR2 = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "₹25,000.00" — line items always show paise, as drawn. */
export function inr2(amount: number): string {
  return Number.isFinite(amount) ? INR2.format(amount) : "—";
}

// ---------------------------------------------------------------------------
// Header
// ---------------------------------------------------------------------------

export function CheckoutHeader({
  headingId,
  eyebrow,
  title,
  sub,
  step,
}: {
  headingId: string;
  eyebrow: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  step: CheckoutStep;
}) {
  return (
    <div className="mb-6">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2
        id={headingId}
        className="m-0 font-display text-[clamp(26px,6vw,32px)] font-bold uppercase leading-[1.02] tracking-[.01em]"
      >
        {title}
      </h2>
      {sub ? <p className="m-0 mt-1.5 text-[14px] text-muted">{sub}</p> : null}
      <div className="mt-5 border-y border-line py-4">
        <CheckoutSteps current={step} />
      </div>
    </div>
  );
}

/** "Review", "Pay" … — the board's step title under the stepper. */
export function StepTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="m-0 mb-4 font-display text-[22px] font-bold uppercase leading-[1.05]">
      {children}
    </h3>
  );
}

// ---------------------------------------------------------------------------
// Step 1 — your details
// ---------------------------------------------------------------------------

export interface CustomerDetails {
  name: string;
  phone: string;
  email: string;
}
export type DetailsField = keyof CustomerDetails;

/** Local checks first, so a bad number costs no request. */
export function validateDetails(
  values: CustomerDetails,
): { field: DetailsField; message: string } | null {
  if (values.name.trim().length < 2) return { field: "name", message: "Enter your full name." };
  if (!isValidIndianMobile(values.phone)) {
    return { field: "phone", message: "Enter a valid 10-digit mobile number." };
  }
  if (!isValidEmail(values.email)) return { field: "email", message: "Enter a valid email address." };
  return null;
}

export function DetailsFields({
  idPrefix,
  values,
  onChange,
  errorField,
  error,
  phoneHint,
  emailHint,
}: {
  idPrefix: string;
  values: CustomerDetails;
  onChange: (field: DetailsField, value: string) => void;
  errorField: string | null;
  error: string | null;
  phoneHint?: string;
  emailHint?: string;
}) {
  const errorFor = (field: DetailsField) => (errorField === field ? (error ?? undefined) : undefined);
  return (
    <div className="grid gap-3.5">
      <Input
        id={`${idPrefix}-name`}
        label="Full name"
        value={values.name}
        onChange={(e) => onChange("name", e.target.value)}
        autoComplete="name"
        error={errorFor("name")}
        required
      />
      <Input
        id={`${idPrefix}-phone`}
        label="Mobile number"
        type="tel"
        inputMode="numeric"
        placeholder="98XXX XXXXX"
        value={values.phone}
        onChange={(e) => onChange("phone", e.target.value)}
        autoComplete="tel"
        hint={phoneHint}
        error={errorFor("phone")}
        required
      />
      <Input
        id={`${idPrefix}-email`}
        label="Email"
        type="email"
        value={values.email}
        onChange={(e) => onChange("email", e.target.value)}
        autoComplete="email"
        hint={emailHint}
        error={errorFor("email")}
        required
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Step 2 — review
// ---------------------------------------------------------------------------

/** What + when/where: bold first line, muted second (board step 2). */
export function OrderSummary({ title, detail }: { title: ReactNode; detail?: ReactNode }) {
  return (
    <div className="rounded-[14px] border border-cream-line bg-cream px-4 py-3.5">
      <p className="m-0 font-bold">{title}</p>
      {detail ? <p className="m-0 mt-0.5 text-[13px] text-muted">{detail}</p> : null}
    </div>
  );
}

/** Line items with the GST shown as included, never added on top. */
export function PriceLines({ label, total }: { label: string; total: number }) {
  return (
    <table className="mt-4 w-full border-collapse text-[14px]">
      <caption className="sr-only">Price, including GST</caption>
      <tbody>
        <tr className="border-b border-line">
          <th scope="row" className="py-3 text-left font-normal">
            {label}
          </th>
          <td className="py-3 text-right tabular-nums">{inr2(total)}</td>
        </tr>
        <tr className="border-b border-line text-muted">
          <th scope="row" className="py-3 text-left font-normal">
            Incl. GST {Math.round(GST_RATE * 100)}%
          </th>
          <td className="py-3 text-right tabular-nums">{inr2(gstIncluded(total))}</td>
        </tr>
        <tr>
          <th scope="row" className="py-3 text-left font-bold">
            Total
          </th>
          <td className="py-3 text-right font-bold tabular-nums">{inr2(total)}</td>
        </tr>
      </tbody>
    </table>
  );
}

export function GuidelinesConsent({
  id,
  checked,
  onChange,
  error,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | null;
}) {
  return (
    <div className="mt-3">
      <div className="flex min-h-11 items-start gap-3 py-2 text-[14px] leading-[1.5]">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[#101013]"
        />
        <label htmlFor={id} className="cursor-pointer">
          I accept the{" "}
          <Link href="/policies/guidelines" target="_blank" className="font-semibold underline underline-offset-2">
            gym guidelines
          </Link>{" "}
          and{" "}
          <Link href="/policies/refund" target="_blank" className="font-semibold underline underline-offset-2">
            refund policy
          </Link>
        </label>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="m-0 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared states
// ---------------------------------------------------------------------------

/** The board's pink "Payment failed" card, used for any failure message. */
export function CheckoutError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="mt-4 rounded-[14px] border border-[#FFB8A6] bg-danger-soft px-4 py-3 text-[14px] leading-[1.55] text-danger"
    >
      {children}
    </div>
  );
}

/**
 * Step 3 while online payment is off (`503 gateway_not_configured`): a
 * designed state, not an error. Says plainly that nothing was charged and
 * gives the selected gym's phone and WhatsApp.
 */
export function GatewayOffline({
  location,
  outcome,
  action,
  waMessage,
  onClose,
  closeLabel = "Close",
}: {
  location: SiteLocation;
  /** "No booking has been made." */
  outcome: string;
  /** "book you into Zumba on Tue 15 Dec at 19:00" */
  action: ReactNode;
  waMessage: string;
  onClose: () => void;
  closeLabel?: string;
}) {
  const wa = whatsappLink(location, waMessage);
  return (
    <div>
      <StepTitle>Pay at the desk for now</StepTitle>
      <div
        role="status"
        className="rounded-[14px] border border-[#FFB8A6] bg-danger-soft px-4 py-3.5 text-[14px] leading-[1.55]"
      >
        <strong>Nothing was charged.</strong> {outcome}
      </div>
      <p className="m-0 mt-4 text-[15px] leading-[1.6]">
        We can&rsquo;t take payments on the website just yet. Call or WhatsApp{" "}
        {location.short_name} and the desk will {action}.
      </p>
      <div className="mt-5 grid gap-2.5">
        <ButtonAnchor href={telLink(location)} block>
          <PhoneIcon size={16} />
          Call {formatPhone(location.phone)}
        </ButtonAnchor>
        {wa ? (
          <ButtonAnchor href={wa} target="_blank" rel="noopener noreferrer" variant="outline" block>
            WhatsApp {location.short_name}
          </ButtonAnchor>
        ) : null}
        <Button variant="ink" block onClick={onClose}>
          {closeLabel}
        </Button>
      </div>
    </div>
  );
}

/**
 * Shown only when the API reports `testMode: true` on the order — never
 * inferred from the shape of a key, so it cannot lie in either direction.
 */
export function TestModeRibbon() {
  return (
    <div className="mb-4 rounded-pill border border-[#F2C27A] bg-warn-soft px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[.08em] text-warn">
      Test mode · no real money moved
    </div>
  );
}

/** "Change details" — the quiet way back to step 1. */
export function BackLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-2 min-h-11 w-full cursor-pointer border-0 bg-transparent text-[13px] text-muted underline underline-offset-2 hover:text-ink"
    >
      {children}
    </button>
  );
}
