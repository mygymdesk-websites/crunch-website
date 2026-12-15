"use client";

import { cn } from "@/lib/cn";

/**
 * The board's quantity pill: − / n / +, 1px #C9C9D0 border, 44px buttons.
 * `size="sm"` is the compact cart-row version (still 40px tall to tap).
 */
export function QtyStepper({
  qty,
  onChange,
  min = 0,
  max = 10,
  size = "md",
  label = "Quantity",
}: {
  qty: number;
  onChange: (next: number) => void;
  /** 0 lets "−" remove the line (cart); 1 keeps it (product page). */
  min?: number;
  max?: number;
  size?: "sm" | "md";
  /** Names the group for screen readers, e.g. the product name. */
  label?: string;
}) {
  const button = cn(
    "grid cursor-pointer place-items-center border-0 bg-transparent text-[20px] leading-none text-ink transition-colors hover:bg-surface2 disabled:cursor-not-allowed disabled:opacity-40",
    size === "md" ? "h-[46px] w-11" : "h-10 w-10",
  );
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex shrink-0 items-center overflow-hidden rounded-pill border border-field-line bg-white"
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, qty - 1))}
        disabled={qty <= min}
        aria-label={qty <= 1 && min === 0 ? "Remove one (removes the item)" : "Fewer"}
        className={button}
      >
        <span aria-hidden="true">−</span>
      </button>
      <span
        className={cn("text-center font-bold", size === "md" ? "w-7 text-[15px]" : "w-6 text-[14px]")}
        aria-live="polite"
      >
        {qty}
      </span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, qty + 1))}
        disabled={qty >= max}
        aria-label="More"
        className={button}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
