import type { ReactNode } from "react";

import { Eyebrow, Heading } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";

/**
 * The shell every card on the client's States board shares: white card, warm
 * hairline, 28 px padding, red eyebrow, 28 px Oswald title, muted body, a row
 * of actions. No hooks, so it renders from server and client components alike.
 *
 * `bare` drops the card chrome for use inside something that is already a
 * card or a modal. `tone="warn"` / `"danger"` tints it for "check this" and
 * "this failed" states.
 */
export function StateCard({
  eyebrow,
  title,
  titleAs = "h2",
  children,
  actions,
  mark,
  tone = "default",
  bare = false,
  align = "left",
  className,
  role,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  /** Keep the heading level honest for where the card sits. */
  titleAs?: "h1" | "h2" | "h3" | "p";
  /** Body copy. Strings are wrapped in a muted paragraph. */
  children?: ReactNode;
  actions?: ReactNode;
  /** Something above the eyebrow: an icon, a tick, a big number. */
  mark?: ReactNode;
  tone?: "default" | "warn" | "danger";
  bare?: boolean;
  align?: "left" | "center";
  className?: string;
  role?: "status" | "alert";
}) {
  const tones = {
    default: "border-card-line bg-white",
    warn: "border-[#F3DDA0] bg-warn-soft",
    danger: "border-[#FFB8A6] bg-danger-soft",
  } as const;

  return (
    <div
      role={role}
      className={cn(
        !bare && "rounded-card border p-7",
        !bare && tones[tone],
        align === "center" && "text-center",
        className,
      )}
    >
      {mark ? <div className={cn("mb-4", align === "center" && "flex justify-center")}>{mark}</div> : null}
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <Heading
        as={titleAs}
        size="sub"
        style={{ fontSize: "clamp(24px, 2.4vw, 28px)", lineHeight: 1.05 }}
      >
        {title}
      </Heading>
      {children ? (
        typeof children === "string" ? (
          <p
            className={cn(
              "m-0 mt-3 max-w-[52ch] text-[15px] leading-[1.6] text-muted",
              align === "center" && "mx-auto",
            )}
          >
            {children}
          </p>
        ) : (
          <div
            className={cn(
              "mt-3 max-w-[52ch] text-[15px] leading-[1.6] text-muted",
              align === "center" && "mx-auto",
            )}
          >
            {children}
          </div>
        )
      ) : null}
      {actions ? (
        <div
          className={cn(
            "mt-5 flex flex-wrap gap-3",
            align === "center" && "justify-center",
          )}
        >
          {actions}
        </div>
      ) : null}
    </div>
  );
}

/** The red circle + ink tick, left-aligned for cards (the modal one centres). */
export function TickMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid h-12 w-12 place-items-center rounded-full bg-accent text-ink",
        className,
      )}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}
