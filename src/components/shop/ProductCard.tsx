"use client";

import Link from "next/link";

import { useLocation } from "@/components/providers/LocationProvider";
import { CoverImage } from "@/components/ui/CoverImage";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format";
import type { MgdProduct } from "@/lib/mgd/types";
import {
  hasDiscount,
  productSlug,
  productTitle,
  stockBadge,
  type StockBadgeKind,
} from "@/lib/shop";

/** Stock line colours from the Shop board (#1C7A43 / #8A4B00 / #5B5B66 / #9A2A0E). */
export const STOCK_TONE: Record<StockBadgeKind, string> = {
  in_stock: "text-ok",
  low_stock: "text-warn",
  elsewhere: "text-muted",
  out: "text-danger",
};

/**
 * A shop card, from a live `website-products` row (Shop board, pin 2).
 *
 * The whole card links to the product page: square photo (striped placeholder
 * when GymDesk has none), brand eyebrow, name, price with the MRP struck only
 * when higher, and the stock line for the SELECTED gym (`stockBadge`):
 * In stock · Few left · At {other gym} only · Out of stock (greyed).
 *
 * `teaser` is the Home board's shop strip: no MRP, stock on the price row as
 * "Pick up today". Callers pass public (test-filtered) products only.
 */
export function ProductCard({
  product,
  teaser = false,
  className,
}: {
  product: MgdProduct;
  teaser?: boolean;
  className?: string;
}) {
  const { location, locations } = useLocation();
  const badge = stockBadge(product, location, locations, { teaser });
  const out = badge.kind === "out";
  const title = productTitle(product);

  // <article> root: Home wraps cards in a rail that sizes `> article`.
  return (
    <article className={cn("flex min-w-0", className)}>
      <Link
        href={`/shop/${productSlug(product)}`}
        className={cn(
          "group flex w-full flex-col overflow-hidden rounded-card border border-card-line bg-white text-ink no-underline",
          "transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-ink hover:text-ink",
        )}
      >
        <div
          className={cn(
            "aspect-square overflow-hidden",
            out && "opacity-50 grayscale",
          )}
        >
          <CoverImage
            src={product.imageUrl}
            alt=""
            placeholderLabel="Product photo"
            imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <div
          className={cn(
            "flex flex-auto flex-col p-3.5 sm:p-4",
            out && "opacity-75",
          )}
        >
          {product.brand ? (
            <div className="text-[12px] uppercase tracking-[.08em] text-muted">
              {product.brand}
            </div>
          ) : null}
          <div
            className={cn(
              "mt-1 font-bold leading-[1.35]",
              teaser ? "mb-2" : "mb-2.5 min-h-11",
            )}
          >
            {title}
          </div>

          <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <strong className={teaser ? "text-[15px]" : "text-[17px]"}>
              {formatINR(product.price)}
            </strong>
            {!teaser && hasDiscount(product) ? (
              <s className="text-[13px] text-muted">
                <span className="sr-only">MRP </span>
                {formatINR(product.mrp!)}
              </s>
            ) : null}
            {teaser ? (
              <span
                className={cn(
                  "ml-auto text-[12px] font-semibold",
                  STOCK_TONE[badge.kind],
                )}
              >
                {badge.label}
              </span>
            ) : null}
          </div>

          {!teaser ? (
            <div
              className={cn(
                "mt-1.5 text-[12px] font-bold",
                STOCK_TONE[badge.kind],
              )}
            >
              {badge.label}
            </div>
          ) : null}
        </div>
      </Link>
    </article>
  );
}
