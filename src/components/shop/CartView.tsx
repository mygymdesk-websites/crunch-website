"use client";

import Link from "next/link";
import { useState } from "react";

import { useCart } from "@/components/providers/CartProvider";
import { useLocation } from "@/components/providers/LocationProvider";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, Eyebrow, Heading, SkeletonBlock } from "@/components/ui/Primitives";
import { formatINR } from "@/lib/format";
import type { MgdProduct } from "@/lib/mgd/types";
import { SHIPPING_FLAT_RATE, productSlug } from "@/lib/shop";
import {
  CartThumb,
  FulfilmentChoice,
  LineNotice,
  SummaryRow,
  UncheckedNotice,
  useCartChecks,
  type Fulfilment,
} from "./CartParts";
import { QtyStepper } from "./QtyStepper";

/**
 * /cart — Cart board (11), pins 1–3.
 *
 *   1 Line items from browser storage, each re-checked against the live
 *     catalogue of the selected gym: a changed price or stock shows a notice
 *     on the line, and a line that is gone or out at this gym stops the order.
 *   2 Fulfilment: pickup at the gym (free) or delivery. The choice travels to
 *     /checkout in the URL; the details form lives there.
 *   3 Summary: prices are all-in, so "Incl. GST" is shown as included — no
 *     tax is added on top and no GST figure is invented (the API carries no
 *     per-product tax rate). The board's coupon box is not drawn: neither the
 *     API nor the order route supports coupons.
 */
export function CartView({
  products,
  degraded,
}: {
  products: MgdProduct[];
  degraded: boolean;
}) {
  const { lines, setQty, remove, hydrated } = useCart();
  const { location } = useLocation();
  const [fulfilment, setFulfilment] = useState<Fulfilment>("pickup");
  const { checks, count, subtotal, blocking, liveById } = useCartChecks(products, degraded);

  if (!hydrated) return <CartSkeleton />;

  if (lines.length === 0) {
    return (
      <div className="rounded-card border border-cream-line bg-cream px-6 py-12 text-center sm:py-16">
        <Heading as="h2" size="section">
          Your cart is empty.
        </Heading>
        <p className="m-0 mx-auto mt-3 max-w-[48ch] text-[16px] text-muted">
          Anything you add from the shop lands here, ready to collect at the{" "}
          {location.short_name} desk or ship to you.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/shop">Visit the shop</ButtonLink>
          <ButtonLink href="/memberships" variant="outline">
            See memberships
          </ButtonLink>
        </div>
      </div>
    );
  }

  const checkoutHref = fulfilment === "courier" ? "/checkout?fulfilment=delivery" : "/checkout";

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      <div className="min-w-0 flex-1">
        <Eyebrow>
          {count} {count === 1 ? "item" : "items"}
        </Eyebrow>
        {degraded ? (
          <div className="mt-3">
            <UncheckedNotice />
          </div>
        ) : null}

        <ul className="m-0 list-none p-0">
          {lines.map((line) => {
            const check = checks.get(line.productId);
            const unit = check?.unitPrice ?? line.snapshot.price;
            const live = liveById.get(line.productId);
            return (
              <li key={line.productId} className="flex gap-4 border-b border-line py-[18px]">
                <CartThumb line={line} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      {line.snapshot.brand ? (
                        <div className="text-[12px] uppercase tracking-[.08em] text-muted">
                          {line.snapshot.brand}
                        </div>
                      ) : null}
                      {live ? (
                        <Link
                          href={`/shop/${productSlug(live)}`}
                          className="font-bold text-ink hover:text-accent-hover"
                        >
                          {line.snapshot.name}
                        </Link>
                      ) : (
                        <div className="font-bold">{line.snapshot.name}</div>
                      )}
                      <div className="text-[13px] text-muted">
                        {line.snapshot.size ? `${line.snapshot.size} · ` : ""}
                        {formatINR(unit)} each
                      </div>
                      <LineNotice check={check} />
                    </div>
                    <div className="shrink-0 font-bold">{formatINR(unit * line.qty)}</div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <QtyStepper
                      size="sm"
                      qty={line.qty}
                      min={0}
                      max={10}
                      onChange={(next) => setQty(line.productId, next)}
                      label={`Quantity of ${line.snapshot.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => remove(line.productId)}
                      className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[13px] text-ink underline underline-offset-2 hover:text-accent-hover"
                    >
                      Remove<span className="sr-only"> {line.snapshot.name}</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <Card className="mt-7 p-[22px]">
          <Eyebrow>Fulfilment</Eyebrow>
          <FulfilmentChoice
            value={fulfilment}
            onChange={setFulfilment}
            gymName={location.short_name}
          />
          <p className="m-0 mt-3 text-[13px] leading-[1.6] text-muted">
            {fulfilment === "pickup"
              ? `Ready at the ${location.short_name} desk within 24 hours — we'll message you when it's bagged.`
              : `Packed at ${location.short_name} and shipped via Shiprocket. Delivery (${formatINR(SHIPPING_FLAT_RATE)} flat) isn't part of the online payment yet: the desk confirms the courier and settles it with you before dispatch.`}
          </p>
        </Card>
      </div>

      <aside aria-label="Order summary" className="w-full lg:sticky lg:top-24 lg:w-[340px] lg:shrink-0">
        <div className="rounded-card border border-card-line bg-surface2 p-6">
          <Eyebrow>Summary</Eyebrow>
          <div className="text-[14px]">
            <SummaryRow label="Items" value={formatINR(subtotal)} />
            <SummaryRow
              label={fulfilment === "pickup" ? "Pickup" : "Delivery"}
              value={fulfilment === "pickup" ? "Free" : `${formatINR(SHIPPING_FLAT_RATE)}, settled before dispatch`}
            />
            <SummaryRow label="Incl. GST" value="Included" muted />
            <SummaryRow label="Total" value={formatINR(subtotal)} strong />
          </div>

          {blocking ? (
            <p className="m-0 mt-3 text-[13px] font-semibold text-danger" role="alert">
              Remove or update the items marked above to continue.
            </p>
          ) : null}

          <div className="mt-4">
            {blocking ? (
              <Button block disabled>
                Continue to checkout
              </Button>
            ) : (
              <ButtonLink href={checkoutHref} block>
                Continue to checkout
              </ButtonLink>
            )}
          </div>
          <p className="m-0 mt-2.5 text-center text-[12px] text-muted">
            Secure payment by Razorpay. GST invoice by email.
          </p>
        </div>
        <p className="m-0 mt-4 text-center">
          <Link href="/shop" className="text-[13px] font-bold uppercase tracking-[.1em] text-ink underline underline-offset-4">
            Keep shopping
          </Link>
        </p>
      </aside>
    </div>
  );
}

function CartSkeleton() {
  return (
    <div className="flex flex-col gap-8 lg:flex-row" role="status" aria-label="Loading your cart">
      <div className="min-w-0 flex-1">
        <SkeletonBlock className="mb-4 h-3 w-20" />
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4 border-b border-line py-[18px]">
            <SkeletonBlock className="h-[72px] w-[72px] shrink-0 sm:h-24 sm:w-24" />
            <div className="flex-1">
              <SkeletonBlock className="mb-2 h-4 w-1/2" />
              <SkeletonBlock className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
      <SkeletonBlock className="h-72 w-full lg:w-[340px]" />
    </div>
  );
}
