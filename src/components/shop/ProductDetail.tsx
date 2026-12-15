"use client";

import Link from "next/link";
import { useState } from "react";

import { useCart } from "@/components/providers/CartProvider";
import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { Card, Heading } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format";
import type { MgdProduct } from "@/lib/mgd/types";
import {
  SHIPPING_FLAT_RATE,
  discountPercent,
  hasDiscount,
  joinNames,
  productSlug,
  stockBadge,
} from "@/lib/shop";
import { STOCK_TONE } from "./ProductCard";
import { QtyStepper } from "./QtyStepper";

const CHIP =
  "inline-flex min-h-11 items-center rounded-pill border px-4 text-[12px] font-semibold uppercase tracking-[.08em]";

/**
 * Product page body (Product board, pins 1–3).
 *
 *   1 Gallery — the GymDesk image, square; striped placeholder when none.
 *     The API sends one image per product, so there is no thumbnail row.
 *   2 Sizes — there is no variant engine: a size run is separate products
 *     sharing name + brand (`sizeSiblings`). Each size links to its own page,
 *     so price, MRP and stock "update" with it; sizes out at this gym stay
 *     visible but disabled. GymDesk has no flavour field → no flavour row.
 *   3 Fulfilment — an explainer, not a choice (that is made in the cart):
 *     pickup is only offered when it is in stock at the selected gym, and the
 *     order always ships from that gym, so out here means Add to cart is off.
 *
 * Stock is the selected gym's (`stockBadge`), never a count.
 */
export function ProductDetail({
  product,
  sizes = [],
}: {
  product: MgdProduct;
  /** The size run including this product (≥ 2), from `sizeSiblings`. */
  sizes?: MgdProduct[];
}) {
  const { location, locations, setLocationSlug } = useLocation();
  const { add } = useCart();
  const [qty, setQty] = useState(1);

  const badge = stockBadge(product, location, locations);
  const orderable = badge.orderable && product.stockStatus !== "out_of_stock";
  const pct = discountPercent(product);
  const here = location.short_name;

  const stockLine =
    badge.kind === "in_stock"
      ? `In stock at ${here}`
      : badge.kind === "low_stock"
        ? `Few left at ${here}`
        : badge.kind === "elsewhere"
          ? `Out of stock at ${here} · in stock at ${joinNames(badge.elsewhere.map((g) => g.short_name))}`
          : `Out of stock at ${here}`;

  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-12">
      <div className="aspect-square overflow-hidden rounded-[14px] border border-card-line bg-white">
        <CoverImage
          src={product.imageUrl}
          alt={product.name}
          placeholderLabel="Product photo"
          eager
        />
      </div>

      <div className="min-w-0">
        {product.brand ? (
          <p className="m-0 text-[13px] uppercase tracking-[.1em] text-muted">{product.brand}</p>
        ) : null}
        <Heading as="h1" size="page" className="mt-1.5 !text-[clamp(36px,4.4vw,52px)] !leading-[1.02]">
          {product.name}
        </Heading>

        <div className="my-4 flex flex-wrap items-center gap-3">
          <span className="font-display text-[40px] font-bold leading-none">
            {formatINR(product.price)}
          </span>
          {hasDiscount(product) ? (
            <s className="text-muted">
              <span className="sr-only">MRP </span>
              {formatINR(product.mrp!)}
            </s>
          ) : null}
          {pct ? (
            <span className="inline-flex min-h-8 items-center rounded-pill border border-[#FFB8A6] bg-white px-3 text-[12px] font-semibold uppercase tracking-[.08em] text-danger">
              {pct}% off
            </span>
          ) : null}
        </div>
        <p className="m-0 text-[13px] text-muted">Inclusive of GST</p>

        <p className={cn("m-0 mt-4 text-[14px] font-bold", STOCK_TONE[badge.kind])} aria-live="polite">
          {stockLine}
        </p>
        {badge.kind === "elsewhere" ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {badge.elsewhere.map((gym) => (
              <button
                key={gym.slug}
                type="button"
                onClick={() => setLocationSlug(gym.slug)}
                className="min-h-11 cursor-pointer border-0 bg-transparent p-0 text-[13px] font-bold uppercase tracking-[.08em] text-ink underline underline-offset-4 hover:text-accent-hover"
              >
                Switch to {gym.short_name}
              </button>
            ))}
          </div>
        ) : null}

        {sizes.length >= 2 ? (
          <div className="mt-6">
            <p className="m-0 mb-2 text-[12px] font-semibold uppercase tracking-[.06em]">Size</p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const current = size.id === product.id;
                const outHere = !stockBadge(size, location, locations).orderable;
                const label = outHere ? `${size.size} · out of stock` : size.size;
                if (current) {
                  return (
                    <span key={size.id} aria-current="true" className={cn(CHIP, "border-ink bg-ink text-white")}>
                      {label}
                    </span>
                  );
                }
                if (outHere) {
                  return (
                    <span
                      key={size.id}
                      aria-disabled="true"
                      className={cn(CHIP, "border-line-strong bg-white text-ink opacity-45")}
                    >
                      {label}
                    </span>
                  );
                }
                return (
                  <Link
                    key={size.id}
                    href={`/shop/${productSlug(size)}`}
                    replace
                    scroll={false}
                    className={cn(CHIP, "border-line-strong bg-white text-ink hover:border-ink hover:text-ink")}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </div>
        ) : product.size ? (
          <div className="mt-6">
            <p className="m-0 mb-2 text-[12px] font-semibold uppercase tracking-[.06em]">Size</p>
            <span className={cn(CHIP, "border-ink bg-ink text-white")}>{product.size}</span>
          </div>
        ) : null}

        <Card className="mt-6 p-[18px]">
          <p className="m-0 font-bold">How do you want it?</p>
          <ul className="m-0 mt-3 grid list-none gap-2 p-0">
            <li
              className={cn(
                "flex items-center gap-3 rounded-[14px] border p-3.5",
                orderable ? "border-ink" : "border-card-line opacity-60",
              )}
            >
              <span className="min-w-0 flex-1">
                <strong className="block">Pick up at {here}</strong>
                <span className={cn("text-[13px]", orderable ? "text-ok" : "text-muted")}>
                  {orderable ? "In stock · collect within 24 hours" : `Not in stock at ${here} right now`}
                </span>
              </span>
              <span className="shrink-0 font-bold">{orderable ? "Free" : "—"}</span>
            </li>
            <li
              className={cn(
                "flex items-center gap-3 rounded-[14px] border border-card-line p-3.5",
                !orderable && "opacity-60",
              )}
            >
              <span className="min-w-0 flex-1">
                <strong className="block">Deliver to me</strong>
                <span className="text-[13px] text-muted">
                  Shiprocket · 3–5 working days · quote at checkout
                </span>
              </span>
              <span className="shrink-0 font-bold">{formatINR(SHIPPING_FLAT_RATE)}</span>
            </li>
          </ul>
          <p className="m-0 mt-3 text-[13px] text-muted">
            {orderable
              ? "Choose pickup or delivery in your cart. Orders are packed at your gym."
              : `Orders are packed at your gym, so this can't be ordered from ${here} until it's back in stock.`}
          </p>
        </Card>

        <div className="mt-5 flex items-center gap-3">
          <QtyStepper
            qty={qty}
            min={1}
            max={10}
            onChange={setQty}
            label={`Quantity of ${product.name}`}
          />
          <div className="min-w-0 flex-1">
            <Button block disabled={!orderable} onClick={() => add(product, qty)}>
              {orderable ? "Add to cart" : "Out of stock"}
            </Button>
          </div>
        </div>

        <p className="m-0 mt-3.5 text-[13px] text-muted">
          GST invoice by email after payment. Returns: see{" "}
          <Link href="/policies/refund" className="text-ink underline underline-offset-2">
            refund policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
