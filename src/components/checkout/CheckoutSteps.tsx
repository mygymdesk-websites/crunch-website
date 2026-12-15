import { CheckIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";

/**
 * The four steps of the checkout panel (Checkout board, 05). One component
 * for every flow that takes money: class booking and membership today, PT and
 * passes when they come.
 *
 * Step 1 is "Your details" (name, mobile, email), not the board's phone OTP —
 * settled with the account owner: OTP needs an SMS provider, DLT and a member
 * lookup the Website API does not have.
 */
export const CHECKOUT_STEPS = ["Your details", "Review", "Pay", "Confirmed"] as const;
export type CheckoutStep = 1 | 2 | 3 | 4;

export function CheckoutSteps({ current }: { current: CheckoutStep }) {
  return (
    <nav aria-label="Checkout steps">
      <ol className="m-0 grid list-none grid-cols-4 gap-1 p-0">
        {CHECKOUT_STEPS.map((label, i) => {
          const n = (i + 1) as CheckoutStep;
          const done = n < current;
          const now = n === current;
          return (
            <li
              key={label}
              aria-current={now ? "step" : undefined}
              className="relative flex flex-col items-center gap-1.5 text-center"
            >
              {i > 0 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-[calc(-50%+20px)] right-[calc(50%+20px)] top-[14px] h-0.5 rounded-pill",
                    n <= current ? "bg-ink" : "bg-line",
                  )}
                />
              ) : null}
              <span
                aria-hidden="true"
                className={cn(
                  "relative grid h-[30px] w-[30px] place-items-center rounded-full font-display text-[15px] font-bold",
                  now && "bg-ink text-white",
                  done && "bg-accent text-ink",
                  !now && !done && "border-[1.5px] border-line-strong bg-white text-muted",
                )}
              >
                {done ? <CheckIcon size={14} strokeWidth={3} /> : n}
              </span>
              <span
                className={cn(
                  "text-[11px] font-bold uppercase leading-tight tracking-[.06em]",
                  now ? "text-ink" : "text-muted",
                )}
              >
                {label}
                <span className="sr-only">{done ? " (done)" : now ? " (current step)" : ""}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <p className="sr-only" aria-live="polite">
        Step {current} of 4: {CHECKOUT_STEPS[current - 1]}
      </p>
    </nav>
  );
}
