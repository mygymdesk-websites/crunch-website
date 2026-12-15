import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * The V2 button: a full pill, uppercase, .1em tracking, 46 px tall by default.
 *
 * Transcribed from the token sheet on the client's Overview board:
 *   primary — Crunch red with INK text and a 3 px ink drop shadow ("JOIN NOW");
 *   ink     — solid ink, white text ("SAVE MY SPOT");
 *   outline — white with a 1.5 px ink border ("SEE PLANS");
 *   onInk   — the outline button inverted, for the ink bands.
 *
 * `dark` and `quiet` are kept as aliases so older call sites still compile
 * while they are moved over.
 */
export type ButtonVariant = "primary" | "ink" | "outline" | "onInk" | "dark" | "quiet";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-pill font-bold uppercase " +
  "tracking-[.1em] whitespace-nowrap text-center no-underline transition-[filter,transform,box-shadow,background-color,color,border-color] " +
  "duration-200 ease-out disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accent-ink border-0 shadow-btn hover:brightness-[1.05] hover:-translate-y-px " +
    "active:translate-y-[2px] active:shadow-none hover:text-accent-ink",
  ink: "bg-ink text-white border-0 hover:bg-[#26262c] hover:text-white",
  outline:
    "bg-white text-ink border-[1.5px] border-ink hover:bg-ink hover:text-white",
  onInk:
    "bg-transparent text-white border-[1.5px] border-white hover:bg-white hover:text-ink",
  dark: "bg-ink text-white border-0 hover:bg-[#26262c] hover:text-white",
  quiet:
    "bg-white text-ink border-[1.5px] border-ink hover:bg-ink hover:text-white",
};

const SIZES: Record<ButtonSize, string> = {
  // The boards draw .btn.sm at 36px, but their own rule is "touch targets
  // 44 px minimum" — the rule wins.
  xs: "min-h-11 px-4 text-[12px]",
  sm: "min-h-11 px-4 text-[12px]",
  md: "min-h-[46px] px-6 text-[13px]",
  lg: "min-h-[52px] px-7 text-[14px]",
};

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Stretch to the container width. */
  block?: boolean;
  className?: string;
  children: ReactNode;
}

type ButtonProps = CommonProps &
  Omit<ComponentPropsWithoutRef<"button">, "className" | "children">;

export function buttonClass({
  variant = "primary",
  size = "md",
  block = false,
  className,
}: Omit<CommonProps, "children">): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], block && "w-full", className);
}

export function Button({
  variant = "primary",
  size = "md",
  block = false,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        buttonClass({ variant, size, block, className }),
        !rest.disabled && "cursor-pointer",
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

type ButtonLinkProps = CommonProps &
  Omit<ComponentPropsWithoutRef<typeof Link>, "className" | "children">;

export function ButtonLink({
  variant = "primary",
  size = "md",
  block = false,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={buttonClass({ variant, size, block, className })} {...rest}>
      {children}
    </Link>
  );
}

/** Same look for an external/`tel:`/`wa.me` link, which `next/link` should not wrap. */
export function ButtonAnchor({
  variant = "primary",
  size = "md",
  block = false,
  className,
  children,
  ...rest
}: CommonProps & Omit<ComponentPropsWithoutRef<"a">, "className" | "children">) {
  return (
    <a className={buttonClass({ variant, size, block, className })} {...rest}>
      {children}
    </a>
  );
}
