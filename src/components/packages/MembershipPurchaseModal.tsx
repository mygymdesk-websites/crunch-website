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
import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Modal, Spinner, SuccessMark } from "@/components/ui/Modal";
import { IST, formatDate, formatINR, formatPhone } from "@/lib/format";
import type { MgdPlan } from "@/lib/mgd/types";
import { planDays, planGroup, planLabel } from "@/lib/plans";
import { openRazorpayCheckout } from "@/lib/razorpay";

/**
 * Buy a membership (or a pass / recovery pack), as the Checkout board's
 * four-step panel: 1 Your details → 2 Review → 3 Pay → 4 Confirmed.
 *
 * Mirrors `BookingModal` deliberately. Same phases, same designed 503 step,
 * same idempotent-retry posture — one shape to learn, and the payment leg
 * resumes in both places the day the gateway is connected.
 *
 * Review is the board's "membership variant of step 2": plan + gym, a start
 * date (the order API takes `startDate`, today … +90 d; the board narrows it
 * to today … +30 d) and the price with GST shown as included. The board's
 * referral-code field is marked CONFIRM by Crunch, so it is left out.
 *
 * RENEWAL IS NORMAL. If the phone already belongs to a member, the API creates
 * a NEW subscription rather than refusing — so nothing here special-cases it.
 * What matters is that the confirmed screen leads with the start and end dates
 * from the response, because for a renewer that is the entire answer to "what
 * did I just buy".
 */

type Phase =
  | "details"
  | "ordering"
  | "confirm"
  | "paying"
  | "gateway_offline"
  | "unavailable"
  | "done";

const STEP_OF: Record<Phase, CheckoutStep> = {
  details: 1,
  confirm: 2,
  unavailable: 2,
  ordering: 3,
  paying: 3,
  gateway_offline: 3,
  done: 4,
};

/** Latest start date the panel offers (board: "today to +30 days"). */
const START_WINDOW_DAYS = 30;

interface Confirmed {
  planName: string;
  startDate: string;
  endDate: string;
  amountCharged: number;
  invoiceNumber: string | null;
  memberAppProvisioned: boolean;
  locationName: string | null;
  alreadyConfirmed: boolean;
}

export function MembershipPurchaseModal({
  plan,
  onClose,
}: {
  plan: MgdPlan | null;
  onClose: () => void;
}) {
  const headingId = useId();
  return (
    <Modal
      open={plan !== null}
      onClose={onClose}
      labelledBy={headingId}
      maxWidth={520}
      variant="panel"
    >
      {/* Keyed so switching plans re-seeds the form rather than carrying state. */}
      {plan ? (
        <PurchaseFlow key={plan.id} plan={plan} headingId={headingId} onClose={onClose} />
      ) : null}
    </Modal>
  );
}

/** ISO date (YYYY-MM-DD) in IST, `offset` days from `now`. */
function isoDateIST(now: Date, offset = 0): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: IST,
  }).format(new Date(now.getTime() + offset * 86_400_000));
}

function PurchaseFlow({
  plan,
  headingId,
  onClose,
}: {
  plan: MgdPlan;
  headingId: string;
  onClose: () => void;
}) {
  const { location } = useLocation();
  const fieldId = useId();

  const [phase, setPhase] = useState<Phase>("details");
  const [values, setValues] = useState<CustomerDetails>({ name: "", phone: "", email: "" });
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [testMode, setTestMode] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [consentError, setConsentError] = useState<string | null>(null);

  // The start-date window, frozen when the panel opens.
  const [{ today, latest }] = useState(() => {
    const now = new Date();
    return { today: isoDateIST(now), latest: isoDateIST(now, START_WINDOW_DAYS) };
  });
  const [startDate, setStartDate] = useState(today);
  const [startError, setStartError] = useState<string | null>(null);

  const group = planGroup(plan);
  const label = planLabel(plan);
  const noun = group === "pass" ? "pass" : group === "recovery" ? "pack" : "membership";
  // A sauna/steam pack is a block of sessions, not a dated term.
  const offerStartDate = group !== "recovery";
  const days = planDays(plan);

  const set = (key: DetailsField, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrorField(null);
  };

  function toConfirm(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const invalid = validateDetails(values);
    if (invalid) {
      setErrorField(invalid.field);
      setError(invalid.message);
      return;
    }
    setPhase("confirm");
  }

  async function pay() {
    if (offerStartDate && (!startDate || startDate < today || startDate > latest)) {
      setStartError(`Pick a start date between today and ${formatDate(`${latest}T00:00:00+05:30`)}.`);
      return;
    }
    if (!accepted) {
      setConsentError("Tick the box to accept the gym guidelines and refund policy.");
      return;
    }
    setError(null);
    setPhase("ordering");

    try {
      const res = await fetch("/api/membership/order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          planId: plan.id,
          ...values,
          // Omitted means "today" to the API, so only a later day is sent.
          startDate: offerStartDate && startDate !== today ? startDate : undefined,
          locationId: location.mgd_location_id ?? undefined,
        }),
      });
      const order = await res.json();

      if (!res.ok || !order.ok) {
        // Expected today: no gateway connected.
        if (
          order?.error === "gateway_not_configured" ||
          order?.error === "gateway_reconnect_required" ||
          order?.error === "plan_upgrade_required"
        ) {
          setPhase("gateway_offline");
          return;
        }
        // The plan went away or lost its price between render and buy.
        if (
          order?.error === "plan_not_found" ||
          order?.error === "plan_not_priced" ||
          order?.error === "order_not_priced"
        ) {
          setError(order.message);
          setPhase("unavailable");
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

      setTestMode(Boolean(order.testMode));
      setPhase("paying");

      const capture = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.razorpayOrderId,
        amount: order.amount, // already paise
        currency: order.currency,
        name: location.name,
        description: `${order.planName} membership`,
        customer: values,
      });

      // Retried on a transport failure: the upstream is idempotent per capture,
      // so a second call returns the original result rather than charging again.
      const confirm = async () =>
        fetch("/api/membership/confirm", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            purchaseId: order.purchaseId,
            payment: {
              orderId: capture.razorpay_order_id,
              captureId: capture.razorpay_payment_id,
              signature: capture.razorpay_signature,
            },
          }),
        });

      let confirmRes: Response;
      try {
        confirmRes = await confirm();
      } catch {
        confirmRes = await confirm();
      }

      const result = await confirmRes.json();
      if (!confirmRes.ok || !result.ok) {
        setError(
          result?.message ??
            "Your payment went through but we couldn't confirm the membership. " +
              "Please call the gym — do not pay again.",
        );
        setPhase("confirm");
        return;
      }

      setConfirmed(result as Confirmed);
      setPhase("done");
    } catch (err) {
      // Includes the customer dismissing Checkout, which is not a failure.
      setError(err instanceof Error ? err.message : "The payment did not complete.");
      setPhase("confirm");
    }
  }

  const header = (
    <CheckoutHeader
      headingId={headingId}
      eyebrow={`${noun.charAt(0).toUpperCase()}${noun.slice(1)} · ${location.short_name}`}
      title={label}
      sub={
        plan.price > 0
          ? [`${formatINR(plan.price)} incl. GST`, plan.intervalLabel].filter(Boolean).join(" · ")
          : plan.intervalLabel || undefined
      }
      step={STEP_OF[phase]}
    />
  );

  // -------------------------------------------------------------------- done
  if (phase === "done" && confirmed) {
    return (
      <div>
        {header}
        {testMode ? <TestModeRibbon /> : null}
        <div className="text-center">
          <SuccessMark />
          <p className="m-0 font-display text-[30px] font-bold uppercase leading-none">
            {confirmed.alreadyConfirmed ? "Already confirmed" : "You’re in."}
          </p>
          <p className="m-0 mt-3 text-[15px] leading-[1.6] text-muted">
            {label} at {confirmed.locationName ?? location.short_name}.
          </p>
        </div>

        {/* Leading with the term: for a renewal this is the whole point. */}
        <div className="mt-5 rounded-[14px] border border-cream-line bg-cream p-4">
          <p className="m-0 text-[11px] font-bold uppercase tracking-[.1em] text-muted">
            Your {noun} runs
          </p>
          <p className="m-0 mt-1 font-display text-[22px] font-bold">
            {formatDate(confirmed.startDate)} – {formatDate(confirmed.endDate)}
          </p>
        </div>

        <dl className="m-0 mt-4 grid gap-0 text-[14px]">
          <div className="flex justify-between gap-4 border-b border-line py-3">
            <dt className="text-muted">Paid</dt>
            <dd className="m-0 font-bold">{formatINR(confirmed.amountCharged)}</dd>
          </div>
          {confirmed.invoiceNumber ? (
            <div className="flex justify-between gap-4 border-b border-line py-3">
              <dt className="text-muted">Invoice</dt>
              <dd className="m-0 font-mono font-bold">{confirmed.invoiceNumber}</dd>
            </div>
          ) : null}
        </dl>

        <p className="m-0 mt-4 text-[14px] leading-[1.6] text-muted">
          Your GST invoice
          {confirmed.memberAppProvisioned ? " and Member App access" : ""} are on their way to{" "}
          <b className="text-ink">{formatPhone(values.phone)}</b> on WhatsApp.
        </p>

        <Button className="mt-5" block onClick={onClose}>
          Done
        </Button>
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
          outcome={`No ${noun} has been created.`}
          action={
            <>
              set up your <b>{label}</b> {noun}, paid by UPI or card at the desk
            </>
          }
          waMessage={`Hi, I'd like to buy the ${label} ${noun}.`}
          onClose={onClose}
        />
      </div>
    );
  }

  // --------------------------------------------------- plan went away
  if (phase === "unavailable") {
    return (
      <div>
        {header}
        <StepTitle>That plan isn&rsquo;t available</StepTitle>
        <p className="m-0 text-[15px] leading-[1.6] text-muted">{error}</p>
        <Button className="mt-6" block onClick={onClose}>
          Back to memberships
        </Button>
      </div>
    );
  }

  if (phase === "ordering") {
    return (
      <div>
        {header}
        <Spinner label="Setting up your payment…" />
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
  if (phase === "confirm") {
    return (
      <div>
        {header}
        <StepTitle>Review</StepTitle>
        <OrderSummary
          title={`${label} · ${location.short_name}`}
          detail={[days > 0 ? `${days} days` : null, `for ${values.name} · ${formatPhone(values.phone)}`]
            .filter(Boolean)
            .join(" · ")}
        />

        {offerStartDate ? (
          <div className="mt-4">
            <Input
              id={`${fieldId}-start`}
              label="Starts"
              type="date"
              min={today}
              max={latest}
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setStartError(null);
              }}
              hint={`Today or any day in the next ${START_WINDOW_DAYS} days.`}
              error={startError}
              required
            />
          </div>
        ) : null}

        {/* Price 0 = "not set" in the MyGymDesk contract, never "free": no
            ₹0.00 total. The order call then answers plan_not_priced. */}
        {plan.price > 0 ? (
          <PriceLines label={label} total={plan.price} />
        ) : (
          <p className="m-0 mt-4 text-[14px] text-muted">
            This plan has no online price yet. The desk will confirm it.
          </p>
        )}

        <p className="m-0 mt-1 text-[12px] leading-[1.6] text-muted">
          Already a member? Buying again adds a new term — the dates you get on the next screen
          are the ones that count.
        </p>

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
          Confirm purchase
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
    <form onSubmit={toConfirm} noValidate>
      {header}
      <StepTitle>Your details</StepTitle>
      <DetailsFields
        idPrefix={fieldId}
        values={values}
        onChange={set}
        errorField={errorField}
        error={error}
        phoneHint="Your Member App access is sent here."
        emailHint="For the GST invoice."
      />

      {error && !errorField ? <CheckoutError>{error}</CheckoutError> : null}

      <Button type="submit" className="mt-5" block>
        Continue
      </Button>
    </form>
  );
}
