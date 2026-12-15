"use client";

import { useMemo, type ReactNode } from "react";

import { type CartLine, useCart } from "@/components/providers/CartProvider";
import { useLocation } from "@/components/providers/LocationProvider";
import { CoverImage } from "@/components/ui/CoverImage";
import { cn } from "@/lib/cn";
import { formatINR } from "@/lib/format";
import type { MgdProduct } from "@/lib/mgd/types";
import { SHIPPING_FLAT_RATE, checkCartLine, joinNames, type LineCheck } from "@/lib/shop";

export type Fulfilment = "pickup" | "courier";

/**
 * The cart re-checked against the live catalogue of the selected gym.
 *
 * `products` is the server's test-filtered catalogue for the gym in the
 * cookie; switching gym in the header refreshes the server page, so the cart
 * re-validates stock for the new gym ("one cart per selected gym; switching
 * gym re-validates stock" — Cart board). Totals use the LIVE price where
 * known; the server re-resolves every price at payment regardless.
 */
export function useCartChecks(products: MgdProduct[], degraded: boolean) {
  const { lines } = useCart();
  const { location, locations } = useLocation();

  return useMemo(() => {
    const liveById = new Map(products.map((p) => [p.id, p]));
    const checks = new Map<string, LineCheck>(
      lines.map((line) => [
        line.productId,
        checkCartLine(line, liveById, location, locations, degraded),
      ]),
    );
    const count = lines.reduce((sum, l) => sum + l.qty, 0);
    const subtotal = lines.reduce(
      (sum, l) => sum + (checks.get(l.productId)?.unitPrice ?? l.snapshot.price) * l.qty,
      0,
    );
    const blocking = lines.some((l) => checks.get(l.productId)?.blocking);
    return { checks, count, subtotal, blocking, liveById };
  }, [lines, products, location, locations, degraded]);
}

/** The notice under a cart line when its price or stock changed. */
export function LineNotice({ check }: { check: LineCheck | undefined }) {
  const { location } = useLocation();
  if (!check) return null;
  const notes: Array<{ text: string; tone: "danger" | "warn" | "muted" }> = [];

  if (check.state === "gone") {
    notes.push({ text: "No longer available — please remove it.", tone: "danger" });
  } else if (check.state === "out") {
    notes.push({
      text:
        `Out of stock at ${location.short_name}` +
        (check.elsewhere.length
          ? ` · in stock at ${joinNames(check.elsewhere.map((g) => g.short_name))}`
          : ""),
      tone: "danger",
    });
  } else if (check.state === "low") {
    notes.push({ text: `Few left at ${location.short_name}`, tone: "warn" });
  }
  if (check.priceWas !== null && check.state !== "gone") {
    notes.push({
      text: `Price changed: now ${formatINR(check.unitPrice)}, was ${formatINR(check.priceWas)}`,
      tone: "warn",
    });
  }
  if (notes.length === 0) return null;

  const tones = { danger: "text-danger", warn: "text-warn", muted: "text-muted" } as const;
  return (
    <span className="mt-1 grid gap-0.5">
      {notes.map((n) => (
        <span key={n.text} className={cn("block text-[12px] font-bold", tones[n.tone])}>
          {n.text}
        </span>
      ))}
    </span>
  );
}

/** Square line photo (striped placeholder when GymDesk has none). */
export function CartThumb({ line, size = "lg" }: { line: CartLine; size?: "lg" | "sm" }) {
  return (
    <span
      className={cn(
        "block shrink-0 overflow-hidden rounded-[10px] border border-card-line",
        size === "lg" ? "h-[72px] w-[72px] sm:h-24 sm:w-24" : "h-14 w-14",
      )}
    >
      <CoverImage src={line.snapshot.imageUrl} alt="" placeholderLabel="Photo" />
    </span>
  );
}

/** One row of the summary table (`.tbl` on the board). */
export function SummaryRow({
  label,
  value,
  muted = false,
  strong = false,
}: {
  label: ReactNode;
  value: ReactNode;
  muted?: boolean;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4 border-b border-line px-3.5 py-3 text-[14px]",
        muted && "text-muted",
      )}
    >
      <span className={strong ? "font-bold" : undefined}>{label}</span>
      <span className={cn("text-right", strong && "text-[20px] font-bold")}>{value}</span>
    </div>
  );
}

/** Pickup / delivery choice — the Cart board's two option cards. */
export function FulfilmentChoice({
  value,
  onChange,
  gymName,
}: {
  value: Fulfilment;
  onChange: (next: Fulfilment) => void;
  gymName: string;
}) {
  return (
    <div role="radiogroup" aria-label="Pickup or delivery" className="grid gap-2.5 sm:grid-cols-2">
      <FulfilmentOption
        selected={value === "pickup"}
        onSelect={() => onChange("pickup")}
        title={`Pick up at ${gymName}`}
        detail="Free · collect within 24 h"
      />
      <FulfilmentOption
        selected={value === "courier"}
        onSelect={() => onChange("courier")}
        title="Delivery"
        // The client's flat rate (boards: "₹79 · 3–5 working days"). The order
        // API cannot charge shipping yet, so it is settled before dispatch and
        // the online total says so — never silently left out.
        detail={`${formatINR(SHIPPING_FLAT_RATE)} flat · settled before dispatch · 3–5 working days`}
      />
    </div>
  );
}

function FulfilmentOption({
  selected,
  onSelect,
  title,
  detail,
}: {
  selected: boolean;
  onSelect: () => void;
  title: string;
  detail: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "min-h-11 cursor-pointer rounded-card bg-white text-left text-ink transition-colors",
        selected
          ? "border-2 border-accent p-[13px]"
          : "border border-card-line p-3.5 hover:border-ink",
      )}
    >
      <strong className="block text-[15px]">{title}</strong>
      <span className="block text-[13px] text-muted">{detail}</span>
    </button>
  );
}

/** Shown when the catalogue could not be read: nothing is flagged, all re-checked at payment. */
export function UncheckedNotice() {
  return (
    <p className="m-0 rounded-field border border-[#F3DDA0] bg-warn-soft px-4 py-3 text-[13px] text-warn">
      We couldn&rsquo;t re-check stock just now. Prices and stock are confirmed
      when you pay.
    </p>
  );
}
