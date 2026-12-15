"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * The V2 dialog shell, two shapes:
 *
 *   center — the pop-up (free trial): white card, 2 px ink border, hard
 *            6 px ink shadow, 22 px radius;
 *   panel  — the checkout flow: "a side panel on desktop and a full screen on
 *            mobile, so the page behind stays put" (Checkout board).
 *
 * Adds the behaviour the static design couldn't express — Escape to close,
 * focus moved into the dialog and restored on close, background scroll locked,
 * and a click on the scrim (but not the panel) dismissing it.
 */
export function Modal({
  open,
  onClose,
  labelledBy,
  children,
  maxWidth = 520,
  className,
  variant = "center",
}: {
  open: boolean;
  onClose: () => void;
  /** id of the element naming this dialog. */
  labelledBy?: string;
  children: ReactNode;
  maxWidth?: number;
  className?: string;
  variant?: "center" | "panel";
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    restoreFocusTo.current = document.activeElement as HTMLElement | null;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      // Keep Tab inside the dialog.
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Focus the panel itself rather than the ✕, so a screen reader announces
    // the dialog before its dismiss control.
    panelRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreFocusTo.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const closeButton = (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close"
      className="absolute right-4 top-4 z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:border-ink"
    >
      <span aria-hidden="true" className="text-[16px] leading-none">✕</span>
    </button>
  );

  if (variant === "panel") {
    return (
      <div
        className="fixed inset-0 z-[200] flex justify-end bg-ink/50"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          tabIndex={-1}
          style={{ maxWidth }}
          className={cn(
            "relative h-full w-full overflow-y-auto bg-white p-6 pt-16 outline-none sm:border-l-2 sm:border-ink sm:p-8 sm:pt-16",
            "animate-[slideInRight_.28s_ease-out_both]",
            className,
          )}
        >
          {closeButton}
          {children}
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[200] grid place-items-center overflow-auto bg-ink/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        style={{ maxWidth }}
        className={cn(
          "relative w-full rounded-card border-2 border-ink bg-white p-6 shadow-hard outline-none sm:p-8",
          className,
        )}
      >
        {closeButton}
        {children}
      </div>
    </div>
  );
}

/** The red circle + ink tick from the "You're in." confirmed state. */
export function SuccessMark() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto mb-[18px] grid h-16 w-16 place-items-center rounded-full bg-accent text-ink"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </div>
  );
}

/** The spinner used by every "…ing" state in the design. */
export function Spinner({ label }: { label: string }) {
  return (
    <div className="py-11 text-center" role="status" aria-live="polite">
      <div
        aria-hidden="true"
        className="mx-auto mb-[18px] h-[38px] w-[38px] animate-[spin_.8s_linear_infinite] rounded-full border-[3px] border-line border-t-accent"
      />
      <div className="font-display text-[20px] font-bold uppercase">
        {label}
      </div>
    </div>
  );
}
