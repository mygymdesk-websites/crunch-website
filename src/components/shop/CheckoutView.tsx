"use client";

import Link from "next/link";
import { useId, useState } from "react";

import { useCart } from "@/components/providers/CartProvider";
import { useLocation } from "@/components/providers/LocationProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { SuccessMark } from "@/components/ui/Modal";
import { Card, Eyebrow, Heading, SkeletonBlock } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { INDIAN_STATES } from "@/lib/fixtures/site-content";
import { formatINR, formatPhone, isValidEmail, isValidIndianMobile } from "@/lib/format";
import { formatAddress, telLink } from "@/lib/location-format";
import type { MgdProduct } from "@/lib/mgd/types";
import { openRazorpayCheckout } from "@/lib/razorpay";
import { SHIPPING_FLAT_RATE } from "@/lib/shop";
import {
  CartThumb,
  FulfilmentChoice,
  LineNotice,
  SummaryRow,
  UncheckedNotice,
  useCartChecks,
  type Fulfilment,
} from "./CartParts";

/**
 * Shop checkout (/checkout) — the step after /cart, in the V2 look: a step
 * bar, white cards with Field inputs, and the summary panel with Pay.
 *
 * The flow is unchanged:
 *   website-shop-order-create → Razorpay Checkout → website-shop-order
 *   → mirror into shop_orders → (courier) Shiprocket, from admin
 *
 * TOTALS. Product prices from the catalogue are ALL-IN — tax already handled —
 * and the order endpoint charges exactly the sum of those lines. So this screen
 * adds nothing on top: no client-computed GST, no shipping line. The number
 * shown is the number charged, which is the only invariant worth protecting on
 * a checkout. (Delivery is arranged after the order because the API has no
 * concept of it; see the note by the fulfilment choice.)
 *
 * The displayed subtotal is still only a display: the server re-resolves every
 * price, and a client figure is never an input to a payment. Lines are shown
 * at the LIVE catalogue price where known (see `useCartChecks`).
 */
export function CheckoutView({
  products,
  degraded = false,
  initialFulfilment = "pickup",
}: {
  products: MgdProduct[];
  degraded?: boolean;
  /** From `/checkout?fulfilment=delivery`, set by the cart. */
  initialFulfilment?: Fulfilment;
}) {
  const { location } = useLocation();
  const { lines, setQty, remove, clear, hydrated } = useCart();
  const [fulfilment, setFulfilment] = useState<Fulfilment>(initialFulfilment);
  const fieldId = useId();
  const { checks, count, subtotal, blocking } = useCartChecks(products, degraded);

  const [values, setValues] = useState({
    name: "",
    phone: "",
    email: "",
    gstin: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    pin: "",
  });
  const set = (key: keyof typeof values) => (value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const [phase, setPhase] = useState<
    "idle" | "working" | "gateway_offline" | "done"
  >("idle");
  const [error, setError] = useState<string | null>(null);
  /** From 409 insufficient_stock — names the offending line and its ceiling. */
  const [shortfall, setShortfall] = useState<{
    productId: string;
    available: number;
  } | null>(null);
  const [receipt, setReceipt] = useState<{
    orderNumber: string;
    invoiceNumber: string | null;
    amountCharged: number;
    oversold: boolean;
    pickupLocationName: string | null;
  } | null>(null);
  const [testMode, setTestMode] = useState(false);

  if (!hydrated) {
    return (
      <div role="status" aria-label="Loading your cart">
        <CheckoutSteps current={2} />
        <div className="flex flex-col gap-8 lg:flex-row">
          <SkeletonBlock className="h-80 flex-1" />
          <SkeletonBlock className="h-80 w-full lg:w-[380px]" />
        </div>
      </div>
    );
  }

  // These come BEFORE the empty-cart check on purpose: a successful order
  // clears the cart, and showing "nothing to check out" to someone who just
  // paid would be the worst possible ending.
  if (phase === "done" && receipt) {
    return (
      <>
        <CheckoutSteps current={4} />
        <Card hard className="mx-auto max-w-[560px] p-8 text-center sm:p-10">
          {testMode ? <TestModeBadge className="mb-5" /> : null}
          <SuccessMark />
          <Heading as="h2" size="section">
            Order placed.
          </Heading>
          <p className="m-0 mt-3 text-[15px] leading-[1.6] text-muted">
            Order <b className="text-ink">{receipt.orderNumber}</b> ·{" "}
            {formatINR(receipt.amountCharged)} paid.
            {receipt.invoiceNumber
              ? ` GST invoice ${receipt.invoiceNumber} is on its way to your email.`
              : " Your GST invoice is on its way to your email."}
          </p>

          {receipt.oversold ? (
            <div className="mt-5 rounded-field border border-[#F3DDA0] bg-warn-soft p-4 text-left text-[13px] leading-[1.65] text-ink">
              <b>We&rsquo;ll confirm availability before dispatch.</b>
              <br />
              One of these went out of stock as you were paying. Your payment is
              safe and the {receipt.pickupLocationName ?? location.short_name} team
              will call you to sort it — nothing further is needed from you.
            </div>
          ) : null}

          <p className="m-0 mt-5 text-[14px] leading-[1.6] text-muted">
            {fulfilment === "pickup"
              ? `Collect from ${receipt.pickupLocationName ?? location.short_name} — we'll message you when it's bagged and ready.`
              : "We'll confirm the courier and tracking as soon as it's packed."}
          </p>

          <div className="mt-6">
            <ButtonLink href="/account" variant="ink" block>
              View my orders
            </ButtonLink>
          </div>
        </Card>
      </>
    );
  }

  if (phase === "gateway_offline") {
    return (
      <>
        <CheckoutSteps current={3} />
        <Card className="mx-auto max-w-[560px] p-8 sm:p-10">
          <Eyebrow>Payment</Eyebrow>
          <Heading as="h2" size="section">
            Paying online is launching soon
          </Heading>
          <p className="m-0 mt-3 text-[15px] leading-[1.6] text-muted">
            We can&rsquo;t take card payments on the site just yet. Call{" "}
            {location.short_name} and the desk will hold these at the counter —
            UPI or card there, with the GST invoice the same minute.
          </p>
          <div className="mt-5 rounded-field border border-cream-line bg-cream p-4">
            <div className="text-[12px] font-bold uppercase tracking-[.1em] text-muted">
              Call {location.short_name}
            </div>
            <a
              href={telLink(location)}
              className="mt-1 block font-display text-[26px] font-bold text-ink hover:text-accent-hover"
            >
              {formatPhone(location.phone)}
            </a>
          </div>
          <p className="m-0 mt-4 text-[13px] leading-[1.6] text-muted">
            Nothing has been charged and your cart is untouched.
          </p>
          <div className="mt-5">
            <Button variant="outline" block onClick={() => setPhase("idle")}>
              Back to checkout
            </Button>
          </div>
        </Card>
      </>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="rounded-card border border-cream-line bg-cream px-6 py-12 text-center sm:py-16">
        <Heading as="h2" size="section">
          Your cart is empty.
        </Heading>
        <p className="m-0 mx-auto mt-3 max-w-[48ch] text-[16px] text-muted">
          Nothing to check out yet. The shop has supplements, apparel and gear
          stocked at {location.short_name}.
        </p>
        <div className="mt-6 flex justify-center">
          <ButtonLink href="/shop">Back to shop</ButtonLink>
        </div>
      </div>
    );
  }

  const isShip = fulfilment === "courier";
  // The charged total IS the line sum: catalogue prices are all-in, and the
  // order endpoint computes from those same figures. Adding a GST line or a
  // shipping fee here would print a number the gateway never asks for.
  const total = subtotal;

  async function pay() {
    setError(null);
    setShortfall(null);

    if (blocking)
      return setError("Some items can't be ordered from this gym — update your cart first.");
    if (values.name.trim().length < 2) return setError("Enter your full name.");
    if (!isValidIndianMobile(values.phone))
      return setError("Enter a valid 10-digit mobile number.");
    if (!isValidEmail(values.email))
      return setError("Enter a valid email address.");
    if (isShip && (!values.line1.trim() || !values.city.trim() || !values.pin.trim()))
      return setError("Enter your delivery address, city and PIN code.");

    setPhase("working");

    const items = lines.map((line) => ({
      productId: line.productId,
      quantity: line.qty,
      name: line.snapshot.name,
      unitPrice: checks.get(line.productId)?.unitPrice ?? line.snapshot.price,
      brand: line.snapshot.brand ?? null,
      imageUrl: line.snapshot.imageUrl ?? null,
    }));

    try {
      const res = await fetch("/api/shop/order-create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          name: values.name,
          phone: values.phone,
          email: values.email,
          locationSlug: location.slug,
        }),
      });
      const order = await res.json();

      if (!res.ok || !order.ok) {
        if (
          order?.error === "gateway_not_configured" ||
          order?.error === "gateway_reconnect_required" ||
          order?.error === "plan_upgrade_required"
        ) {
          setPhase("gateway_offline");
          return;
        }
        // Stock moved under us. Name the line and its ceiling so the customer
        // can fix the one that is short instead of guessing.
        if (order?.error === "insufficient_stock" && order?.productId) {
          setShortfall({
            productId: order.productId,
            available: Number(order.available ?? 0),
          });
        }
        setError(order?.message ?? "We couldn't start the payment.");
        setPhase("idle");
        return;
      }

      setTestMode(Boolean(order.testMode));

      const capture = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.razorpayOrderId,
        amount: order.amountInPaise, // paise — NOT order.amount, which is rupees
        currency: order.currency,
        name: location.name,
        description: `Shop order ${order.orderNumber}`,
        customer: { name: values.name, phone: values.phone, email: values.email },
      });

      const confirm = () =>
        fetch("/api/shop/confirm", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            orderId: order.orderId,
            payment: {
              orderId: capture.razorpay_order_id,
              captureId: capture.razorpay_payment_id,
              signature: capture.razorpay_signature,
            },
            fulfilment,
            locationSlug: location.slug,
            name: values.name,
            phone: values.phone,
            email: values.email,
            gstin: values.gstin || undefined,
            address: isShip
              ? {
                  line1: values.line1,
                  line2: values.line2,
                  city: values.city,
                  state: values.state,
                  postalCode: values.pin,
                }
              : undefined,
            items,
          }),
        });

      // Idempotent upstream, so a transport drop after capture is recoverable
      // by simply asking again rather than stranding a paid order.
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
            "Your payment went through but we couldn't confirm the order. " +
              "Please call the gym — do not pay again.",
        );
        setPhase("idle");
        return;
      }

      setReceipt(result);
      clear();
      setPhase("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The payment did not complete.");
      setPhase("idle");
    }
  }

  return (
    <>
      <CheckoutSteps current={phase === "working" ? 3 : 2} />

      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div className="grid min-w-0 flex-1 gap-5">
          <Card className="p-[22px] sm:p-7">
            <Eyebrow>Your details</Eyebrow>
            <div className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id={`${fieldId}-name`}
                  label="Name"
                  autoComplete="name"
                  value={values.name}
                  onChange={(e) => set("name")(e.target.value)}
                />
                <Input
                  id={`${fieldId}-phone`}
                  label="Mobile"
                  placeholder="+91"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={values.phone}
                  onChange={(e) => set("phone")(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id={`${fieldId}-email`}
                  label="Email for invoice"
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  onChange={(e) => set("email")(e.target.value)}
                />
                <Input
                  id={`${fieldId}-gstin`}
                  label="GSTIN (optional)"
                  hint="For company invoices."
                  autoComplete="off"
                  value={values.gstin}
                  onChange={(e) => set("gstin")(e.target.value)}
                />
              </div>
            </div>
          </Card>

          <Card className="p-[22px] sm:p-7">
            <Eyebrow>Fulfilment</Eyebrow>
            <FulfilmentChoice
              value={fulfilment}
              onChange={setFulfilment}
              gymName={location.short_name}
              deliveryFee={formatINR(SHIPPING_FLAT_RATE)}
            />

            {isShip ? (
              <div className="mt-5 grid gap-4">
                {/* The API charges product lines only — it has no delivery
                    concept — so a courier fee cannot be collected on this
                    rail. Saying so beats printing a number nobody is charged. */}
                <p className="m-0 text-[13px] leading-[1.6] text-muted">
                  Packed at {location.short_name} and shipped via Shiprocket.
                  Delivery isn&rsquo;t part of this payment: we&rsquo;ll confirm the
                  courier and any charge before dispatch.
                </p>
                <Input
                  id={`${fieldId}-line1`}
                  label="Flat / house no., building"
                  autoComplete="address-line1"
                  value={values.line1}
                  onChange={(e) => set("line1")(e.target.value)}
                />
                <Input
                  id={`${fieldId}-line2`}
                  label="Street, area, landmark"
                  autoComplete="address-line2"
                  value={values.line2}
                  onChange={(e) => set("line2")(e.target.value)}
                />
                <div className="grid gap-4 sm:grid-cols-3">
                  <Input
                    id={`${fieldId}-city`}
                    label="City"
                    autoComplete="address-level2"
                    value={values.city}
                    onChange={(e) => set("city")(e.target.value)}
                  />
                  <Select
                    id={`${fieldId}-state`}
                    label="State"
                    autoComplete="address-level1"
                    value={values.state}
                    onChange={(e) => set("state")(e.target.value)}
                  >
                    <option value="">Select</option>
                    {INDIAN_STATES.map((state) => (
                      <option key={state}>{state}</option>
                    ))}
                  </Select>
                  <Input
                    id={`${fieldId}-pin`}
                    label="PIN code"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    value={values.pin}
                    onChange={(e) => set("pin")(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-5 rounded-field border border-cream-line bg-cream p-4 text-[14px] leading-[1.65] text-muted">
                <b className="text-ink">{location.name}</b>
                <br />
                {formatAddress(location)}
                <br />
                {location.hours_summary} · Collect within 24 hours, carry a photo ID.
              </div>
            )}
          </Card>
        </div>

        <aside
          aria-label="Order summary"
          className="w-full lg:sticky lg:top-24 lg:w-[380px] lg:shrink-0"
        >
          <div className="rounded-card border border-card-line bg-surface2 p-6">
            <div className="flex items-start justify-between gap-3">
              <Eyebrow>Summary</Eyebrow>
              <Link
                href="/cart"
                className="text-[12px] font-bold uppercase tracking-[.1em] text-ink underline underline-offset-4"
              >
                Edit cart
              </Link>
            </div>

            {degraded ? (
              <div className="mb-3">
                <UncheckedNotice />
              </div>
            ) : null}

            <ul className="m-0 list-none p-0">
              {lines.map((line) => {
                const check = checks.get(line.productId);
                const unit = check?.unitPrice ?? line.snapshot.price;
                return (
                  <li
                    key={line.productId}
                    className="flex gap-3 border-b border-line py-3 first:pt-1"
                  >
                    <CartThumb line={line} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <span className="min-w-0 text-[14px] font-bold leading-[1.35]">
                          {line.snapshot.name}
                        </span>
                        <span className="shrink-0 text-[14px] font-bold">
                          {formatINR(unit * line.qty)}
                        </span>
                      </div>
                      <span className="block text-[12px] text-muted">
                        {line.snapshot.size ? `${line.snapshot.size} · ` : ""}
                        Qty {line.qty} × {formatINR(unit)}
                      </span>
                      <LineNotice check={check} />
                      {/* The gym ran short between adding and paying. Correcting
                          it in place beats a generic error that makes the
                          customer guess which of six lines is the problem. */}
                      {shortfall?.productId === line.productId ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (shortfall.available > 0) {
                              setQty(line.productId, shortfall.available);
                            } else {
                              remove(line.productId);
                            }
                            setShortfall(null);
                            setError(null);
                          }}
                          className="mt-1.5 min-h-9 cursor-pointer rounded-pill border border-danger bg-danger-soft px-3 text-[11px] font-bold uppercase tracking-[.08em] text-danger"
                        >
                          {shortfall.available > 0
                            ? `Only ${shortfall.available} left — set to ${shortfall.available}`
                            : "Sold out — remove"}
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-2">
              <SummaryRow
                label={`Items (${count})`}
                value={formatINR(subtotal)}
              />
              <SummaryRow
                label={isShip ? "Delivery" : "Pickup"}
                value={isShip ? "Confirmed before dispatch" : "Free"}
              />
              <SummaryRow label="Incl. GST" value="Included" muted />
              <SummaryRow label="Total" value={formatINR(total)} strong />
            </div>

            {testMode ? <TestModeBadge className="mt-4" /> : null}

            <div className="mt-4">
              <Button
                block
                size="lg"
                onClick={pay}
                disabled={phase === "working"}
                aria-busy={phase === "working"}
              >
                {phase === "working" ? "Working…" : `Pay ${formatINR(total)}`}
              </Button>
            </div>

            {error ? (
              <p className="m-0 mt-3.5 text-[13px] font-semibold leading-[1.6] text-danger" role="alert">
                {error}
              </p>
            ) : null}

            <p className="m-0 mt-3.5 text-center text-[12px] leading-[1.6] text-muted">
              Secure payment by Razorpay: UPI, cards and netbanking. GST invoice
              by email. See our{" "}
              <Link href="/policies/refund" className="text-ink underline underline-offset-2">
                refund policy
              </Link>
              .
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}

const STEPS = ["Cart", "Details", "Payment", "Done"] as const;

/**
 * The step bar: ink numbered circles + Oswald labels (Checkout board). Done
 * steps fill red with a tick; the current step is ink. "Cart" links back.
 */
function CheckoutSteps({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <ol aria-label="Checkout steps" className="m-0 mb-8 flex list-none flex-wrap items-center gap-x-3 gap-y-2 p-0">
      {STEPS.map((label, index) => {
        const n = index + 1;
        const done = n < current;
        const now = n === current;
        const inner = (
          <>
            <span
              aria-hidden="true"
              className={cn(
                "grid h-7 w-7 shrink-0 place-items-center rounded-full text-[13px] font-bold",
                done && "bg-accent text-ink",
                now && "bg-ink text-white",
                !done && !now && "border border-line-strong bg-white text-muted",
              )}
            >
              {done ? "✓" : n}
            </span>
            <span
              className={cn(
                "font-display text-[16px] font-bold uppercase tracking-[.01em]",
                done || now ? "text-ink" : "text-muted",
              )}
            >
              {label}
              <span className="sr-only">{done ? " (done)" : now ? " (current step)" : ""}</span>
            </span>
          </>
        );
        return (
          <li key={label} className="flex items-center gap-3" aria-current={now ? "step" : undefined}>
            {n === 1 && current < 4 ? (
              <Link href="/cart" className="flex min-h-11 items-center gap-2 text-ink hover:text-accent-hover">
                {inner}
              </Link>
            ) : (
              <span className="flex min-h-11 items-center gap-2">{inner}</span>
            )}
            {n < STEPS.length ? (
              <span aria-hidden="true" className="hidden h-px w-8 bg-line-strong sm:block" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function TestModeBadge({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-pill border border-accent bg-accent-soft px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[.08em]",
        className,
      )}
    >
      Test mode — no real money moved
    </div>
  );
}
