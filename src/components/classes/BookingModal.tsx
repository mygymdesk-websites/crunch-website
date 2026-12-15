"use client";

import { useId, useState } from "react";

import {
  BackLink,
  CheckoutError,
  CheckoutHeader,
  DetailsFields,
  GatewayOffline,
  GuidelinesConsent,
  OrderSummary,
  PriceLines,
  StepTitle,
  TestModeRibbon,
  validateDetails,
  type CustomerDetails,
  type DetailsField,
} from "@/components/checkout/CheckoutParts";
import type { CheckoutStep } from "@/components/checkout/CheckoutSteps";
import { classBookingIcs, downloadIcs } from "@/components/checkout/ics";
import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Modal, Spinner, SuccessMark } from "@/components/ui/Modal";
import {
  DAY_LABELS_FULL,
  formatDuration,
  formatINR,
  formatPhone,
  formatTime,
} from "@/lib/format";
import { formatAddress } from "@/lib/location-format";
import type { MgdClassSession } from "@/lib/mgd/types";
import { openRazorpayCheckout } from "@/lib/razorpay";

import { dayDateLabel, nextOccurrenceDate } from "./schedule-view";

/**
 * Book a class, as the Checkout board's four-step panel (side panel on
 * desktop, full screen on mobile): 1 Your details → 2 Review → 3 Pay →
 * 4 Confirmed.
 *
 * Two things shape this component.
 *
 * ONE: the session id in the timetable is not safe to book. `website-classes`
 * returns a weekly template whose `id` is the next real occurrence, and it
 * rolls forward. So the panel never books the id it was handed — it posts the
 * stable `templateKey` to `/api/booking/quote`, which re-resolves the current
 * id from a fresh read and returns the authoritative price with it. The GST
 * line on Review is computed from THAT amount.
 *
 * TWO: online payment is not switched on yet. `/api/booking/order` returns
 * `503 gateway_not_configured`, which is a designed state here (step 3, "pay
 * at the desk"), not an error. When the client's Razorpay credentials land,
 * that same route starts returning orders and the flow continues into
 * Checkout with no change to this file's structure.
 */

type Phase =
  | "details"
  | "quoting"
  | "confirm"
  | "paying"
  | "gateway_offline"
  | "confirmed"
  | "unavailable";

const STEP_OF: Record<Phase, CheckoutStep> = {
  details: 1,
  quoting: 2,
  confirm: 2,
  unavailable: 2,
  paying: 3,
  gateway_offline: 3,
  confirmed: 4,
};

interface Quote {
  sessionId: string;
  name: string;
  dayOfWeek: number;
  startTime: string;
  durationMin: number;
  instructorName: string | null;
  spotsLeft: number;
  amount: number;
  currency: string;
  locationName: string | null;
}

interface Confirmed {
  bookingId: string;
  amountCharged: number;
  locationName: string | null;
}

export function BookingModal({
  session,
  open,
  onClose,
}: {
  session: MgdClassSession | null;
  open: boolean;
  onClose: () => void;
}) {
  const headingId = useId();

  return (
    <Modal open={open} onClose={onClose} labelledBy={headingId} maxWidth={520} variant="panel">
      {/*
        Keyed on the session so picking a different slot re-seeds the form and
        drops any previous quote, without an effect that writes state on open.
      */}
      {session ? (
        <BookingFlow
          key={session.templateKey}
          headingId={headingId}
          session={session}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

/** "Tue 15 Dec · 19:00" — the date of the occurrence a booking resolves to. */
function whenOf(slot: { dayOfWeek: number; startTime: string }, now: Date): {
  label: string;
  date: string | null;
} {
  const date = nextOccurrenceDate(slot, now);
  const time = formatTime(slot.startTime);
  return {
    date,
    label: date
      ? `${dayDateLabel(date, slot.dayOfWeek)} · ${time}`
      : `${DAY_LABELS_FULL[slot.dayOfWeek] ?? ""} ${time}`.trim(),
  };
}

function BookingFlow({
  headingId,
  session,
  onClose,
}: {
  headingId: string;
  session: MgdClassSession;
  onClose: () => void;
}) {
  const { location } = useLocation();
  const fieldId = useId();

  const [phase, setPhase] = useState<Phase>("details");
  const [values, setValues] = useState<CustomerDetails>({ name: "", phone: "", email: "" });
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [testMode, setTestMode] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);
  // Frozen when the panel opens, so the date shown can't tick over mid-flow.
  const [openedAt] = useState(() => new Date());

  const set = (key: DetailsField, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrorField(null);
  };

  // What the visitor sees: the quote once we have it, else the timetable row.
  const slot = quote ?? session;
  const when = whenOf(slot, openedAt);
  const gymName = quote?.locationName ?? location.short_name;
  const coach = quote ? quote.instructorName : session.instructorName;

  /** Details → quote. Validates locally first so a bad phone costs no request. */
  async function submitDetails(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const invalid = validateDetails(values);
    if (invalid) {
      setErrorField(invalid.field);
      setError(invalid.message);
      return;
    }

    setPhase("quoting");
    try {
      const res = await fetch("/api/booking/quote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          templateKey: session.templateKey,
          locationId: session.locationId,
        }),
      });
      const body = await res.json();

      if (!res.ok || !body.ok) {
        setError(body?.message ?? "We couldn't check that slot. Please try again.");
        // A slot that filled or rolled off is not something a retry fixes.
        setPhase(
          body?.error === "slot_full" ||
            body?.error === "session_not_found" ||
            body?.error === "session_not_priced"
            ? "unavailable"
            : "details",
        );
        return;
      }

      setQuote(body as Quote);
      setPhase("confirm");
    } catch {
      setError("We couldn't reach the booking system. Please try again.");
      setPhase("details");
    }
  }

  /** Review → order → Checkout → booking. */
  async function pay() {
    if (!quote) return;
    if (!accepted) {
      setConsentError("Tick the box to accept the gym guidelines and refund policy.");
      return;
    }
    setError(null);
    setPhase("paying");

    try {
      const res = await fetch("/api/booking/order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId: quote.sessionId, ...values }),
      });
      const order = await res.json();

      if (!res.ok || !order.ok) {
        // The expected state today: the gym has not connected a gateway.
        if (
          order?.error === "gateway_not_configured" ||
          order?.error === "gateway_reconnect_required"
        ) {
          setPhase("gateway_offline");
          return;
        }
        // The server re-validates the details; send the visitor to the field.
        if (order?.field === "name" || order?.field === "phone" || order?.field === "email") {
          setErrorField(order.field);
          setError(order.message ?? "Check your details.");
          setPhase("details");
          return;
        }
        setError(order?.message ?? "We couldn't start the payment.");
        setPhase("confirm");
        return;
      }

      // TEST MODE comes from the API's own flag, never inferred from a key.
      setTestMode(Boolean(order.testMode));

      const capture = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: location.name,
        description: `${session.name} · ${when.label}`,
        customer: values,
      });

      const confirmRes = await fetch("/api/booking/confirm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId: quote.sessionId,
          ...values,
          payment: {
            orderId: capture.razorpay_order_id,
            captureId: capture.razorpay_payment_id,
            signature: capture.razorpay_signature,
          },
        }),
      });
      const booking = await confirmRes.json();

      if (!confirmRes.ok || !booking.ok) {
        setError(
          booking?.message ??
            "Your payment went through but we couldn't confirm the booking. " +
              "Please call the gym — do not pay again.",
        );
        setPhase("confirm");
        return;
      }

      setConfirmed(booking as Confirmed);
      setPhase("confirmed");
    } catch (err) {
      // Includes the customer closing Checkout, which is not a failure.
      setError(err instanceof Error ? err.message : "The payment did not complete.");
      setPhase("confirm");
    }
  }

  function addToCalendar() {
    if (!confirmed || !when.date) return;
    const ics = classBookingIcs({
      uid: `booking-${confirmed.bookingId}@${window.location.host}`,
      title: `${slot.name} · ${location.name}`,
      date: when.date,
      startTime: slot.startTime,
      durationMin: slot.durationMin,
      location: `${location.name}, ${formatAddress(location)}`,
      description: [
        coach ? `Coach: ${coach}.` : null,
        `Booking ref: ${confirmed.bookingId}.`,
        "Need to cancel? Do it more than 4 hours before the class starts.",
      ]
        .filter(Boolean)
        .join(" "),
    });
    if (ics) downloadIcs(`${slot.name.replace(/[^\w]+/g, "-").toLowerCase()}-${when.date}.ics`, ics);
  }

  const step = STEP_OF[phase];
  const header = (
    <CheckoutHeader
      headingId={headingId}
      eyebrow={`Book a class · ${location.short_name}`}
      title={slot.name}
      sub={[when.label, formatDuration(slot.durationMin), coach].filter(Boolean).join(" · ")}
      step={step}
    />
  );

  // ---------------------------------------------------------------- confirmed
  if (phase === "confirmed" && confirmed) {
    return (
      <div>
        {header}
        {testMode ? <TestModeRibbon /> : null}
        <div className="text-center">
          <SuccessMark />
          <p className="m-0 font-display text-[30px] font-bold uppercase leading-none">
            You&rsquo;re in.
          </p>
          <p className="m-0 mt-3 text-[15px] leading-[1.6] text-muted">
            {slot.name} · {when.label} at {confirmed.locationName ?? gymName}. We&rsquo;ve emailed
            your confirmation to <b className="text-ink">{values.email}</b>.
          </p>
          <p className="m-0 mt-2 text-[13px] text-muted">Paid {formatINR(confirmed.amountCharged)}</p>
          <div className="mt-6 grid gap-2.5">
            {when.date ? (
              <Button variant="ink" block onClick={addToCalendar}>
                Add to calendar
              </Button>
            ) : null}
            <Button variant="outline" block onClick={onClose}>
              Done
            </Button>
          </div>
          <p className="m-0 mt-4 text-[13px] text-muted">
            Booking ref{" "}
            <b className="font-mono text-ink">{confirmed.bookingId.slice(0, 8).toUpperCase()}</b>
          </p>
        </div>
      </div>
    );
  }

  // ------------------------------------------------- gateway not switched on
  if (phase === "gateway_offline") {
    return (
      <div>
        {header}
        <GatewayOffline
          location={location}
          outcome="No booking has been made."
          action={
            <>
              book you into <b>{slot.name}</b> on {when.label}. Your place isn&rsquo;t held until
              you do
            </>
          }
          waMessage={`Hi, I'd like to book ${slot.name} on ${when.label}.`}
          onClose={onClose}
        />
      </div>
    );
  }

  // ------------------------------------------------------- slot went away
  if (phase === "unavailable") {
    return (
      <div>
        {header}
        <StepTitle>That slot isn&rsquo;t available</StepTitle>
        <p className="m-0 text-[15px] leading-[1.6] text-muted">{error}</p>
        <Button className="mt-6" block onClick={onClose}>
          Pick another class
        </Button>
      </div>
    );
  }

  // --------------------------------------------------------------- in flight
  if (phase === "quoting") {
    return (
      <div>
        {header}
        <Spinner label="Checking that slot…" />
      </div>
    );
  }
  if (phase === "paying") {
    return (
      <div>
        {header}
        {testMode ? <TestModeRibbon /> : null}
        <Spinner label="Opening payment…" />
        <p className="m-0 text-center text-[13px] leading-[1.6] text-muted">
          Finish paying in the Razorpay window (UPI, cards or netbanking). Keep this panel open
          until it confirms.
        </p>
      </div>
    );
  }

  // ------------------------------------------------------------------ review
  if (phase === "confirm" && quote) {
    return (
      <div>
        {header}
        <StepTitle>Review</StepTitle>
        <OrderSummary
          title={`${quote.name} · ${when.label}`}
          detail={[quote.instructorName, gymName, formatDuration(quote.durationMin)]
            .filter(Boolean)
            .join(" · ")}
        />
        <p className="m-0 mt-3 text-[13px] text-muted">
          Booking for <b className="text-ink">{values.name}</b> · {formatPhone(values.phone)}
        </p>
        {quote.spotsLeft <= 3 ? (
          <p className="m-0 mt-2 text-[13px] font-bold text-warn">
            Only {quote.spotsLeft} spot{quote.spotsLeft === 1 ? "" : "s"} left.
          </p>
        ) : null}

        <PriceLines label="Drop-in" total={quote.amount} />

        <GuidelinesConsent
          id={`${fieldId}-consent`}
          checked={accepted}
          onChange={(next) => {
            setAccepted(next);
            if (next) setConsentError(null);
          }}
          error={consentError}
        />

        {error ? <CheckoutError>{error}</CheckoutError> : null}

        <Button className="mt-5" block onClick={pay}>
          Confirm booking
        </Button>
        <BackLink
          onClick={() => {
            setError(null);
            setPhase("details");
          }}
        >
          Change details
        </BackLink>
      </div>
    );
  }

  // ----------------------------------------------------------------- details
  return (
    <form onSubmit={submitDetails} noValidate>
      {header}
      <StepTitle>Your details</StepTitle>
      <DetailsFields
        idPrefix={fieldId}
        values={values}
        onChange={set}
        errorField={errorField}
        error={error}
        phoneHint="We'll text your booking confirmation here."
      />

      {/*
        Indicative: the amount actually charged is re-quoted from the
        authoritative price endpoint on the next step, so this can never be
        the number someone is billed.
      */}
      {session.priceNonMember > 0 ? (
        <p className="m-0 mt-4 text-[13px] text-muted">
          Drop-in <b className="text-ink">{formatINR(session.priceNonMember)}</b> incl. GST. You&rsquo;ll
          see the total before you pay.
        </p>
      ) : null}

      {error && !errorField ? <CheckoutError>{error}</CheckoutError> : null}

      <Button type="submit" className="mt-5" block>
        Continue
      </Button>
      <p className="m-0 mt-3 text-center text-[12px] leading-[1.6] text-muted">
        Class fee is charged at booking. Cancellations follow the gym&rsquo;s class policy.
      </p>
    </form>
  );
}
