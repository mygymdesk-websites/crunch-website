"use client";

import Link from "next/link";
import { useEffect, useId, useRef } from "react";

import { useCart } from "@/components/providers/CartProvider";
import { buttonClass } from "@/components/ui/Button";
import { CoverImage } from "@/components/ui/CoverImage";
import { formatINR } from "@/lib/format";
import { QtyStepper } from "./QtyStepper";

/** Kept for any old import; the stepper lives in `./QtyStepper`. */
export { QtyStepper };

/**
 * The slide-in mini cart. Adding to cart opens it (the CartProvider does that
 * on every add), so the shopper sees the item land without leaving the page;
 * "View cart" goes to /cart (the full Cart board) and "Checkout" straight on.
 *
 * Totals are the stored line prices, all-in — "Incl. GST" is shown as
 * included, never added on top (that is what checkout charges). The cart page
 * re-checks every line against live price and stock.
 */
export function CartDrawer() {
  const { isOpen, closeCart, lines, setQty, remove } = useCart();
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const restoreTo = document.activeElement as HTMLElement | null;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeCart();
        return;
      }
      if (event.key !== "Tab") return;
      // Keep Tab inside the drawer.
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
      restoreTo?.focus?.();
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.snapshot.price * line.qty, 0);

  return (
    <div
      className="fixed inset-0 z-[220] flex justify-end bg-ink/50"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeCart();
      }}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="flex h-full w-[min(420px,100%)] animate-[slideInRight_.28s_ease-out_both] flex-col bg-white outline-none sm:border-l-2 sm:border-ink"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2
            id={titleId}
            className="m-0 font-display text-[24px] font-bold uppercase leading-none tracking-[.01em]"
          >
            Your cart{count > 0 ? ` · ${count}` : ""}
          </h2>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:border-ink"
          >
            <span aria-hidden="true" className="text-[16px] leading-none">✕</span>
          </button>
        </div>

        <div className="flex-auto overflow-y-auto px-5">
          {lines.length === 0 ? (
            <div className="py-16 text-center">
              <div className="font-display text-[22px] font-bold uppercase">Your cart is empty</div>
              <p className="m-0 mt-2 text-[14px] text-muted">
                Add something from the shop to get started.
              </p>
            </div>
          ) : (
            <ul className="m-0 list-none p-0">
              {lines.map((line) => (
                <li key={line.productId} className="flex gap-3 border-b border-line py-4">
                  <span className="block h-16 w-16 shrink-0 overflow-hidden rounded-[10px] border border-card-line">
                    <CoverImage src={line.snapshot.imageUrl} alt="" placeholderLabel="Photo" />
                  </span>
                  <div className="min-w-0 flex-auto">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold leading-[1.35]">{line.snapshot.name}</div>
                        {line.snapshot.size || line.snapshot.brand ? (
                          <div className="text-[12px] text-muted">
                            {[line.snapshot.brand, line.snapshot.size].filter(Boolean).join(" · ")}
                          </div>
                        ) : null}
                      </div>
                      <div className="shrink-0 text-[14px] font-bold">
                        {formatINR(line.snapshot.price * line.qty)}
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3">
                      <QtyStepper
                        size="sm"
                        qty={line.qty}
                        min={0}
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
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-line bg-surface2 px-5 pb-5 pt-4">
          {lines.length > 0 ? (
            <>
              <div className="flex justify-between text-[14px]">
                <span>Items</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="mt-1.5 flex justify-between text-[14px] text-muted">
                <span>Incl. GST</span>
                <span>Included</span>
              </div>
              <div className="mt-2 flex justify-between text-[18px] font-bold">
                <span>Total</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <Link href="/cart" onClick={closeCart} className={buttonClass({ variant: "outline", block: true })}>
                  View cart
                </Link>
                <Link href="/checkout" onClick={closeCart} className={buttonClass({ block: true })}>
                  Checkout
                </Link>
              </div>
            </>
          ) : (
            <Link href="/shop" onClick={closeCart} className={buttonClass({ variant: "outline", block: true })}>
              Browse the shop
            </Link>
          )}
        </div>
      </aside>
    </div>
  );
}
