import Link from "next/link";

import { cn } from "@/lib/cn";

/**
 * The wordmark from the client's templates: "CRUNCH." in Oswald 700 with a
 * Crunch-red full stop. Markup rather than an asset so a real logo is a
 * one-file swap.
 */
export function Logo({
  size = "header",
  className,
  href = "/",
  onInk = false,
}: {
  size?: "header" | "footer" | "mobile";
  className?: string;
  href?: string | null;
  onInk?: boolean;
}) {
  const text = size === "mobile" ? "text-[24px]" : "text-[28px]";
  const mark = (
    <span
      className={cn(
        "font-display font-bold uppercase leading-none tracking-[.01em]",
        onInk ? "text-white" : "text-ink",
        text,
      )}
    >
      Crunch<span className="text-accent">.</span>
    </span>
  );

  if (!href) {
    return <div className={cn("inline-flex shrink-0 items-center", className)}>{mark}</div>;
  }

  return (
    <Link
      href={href}
      aria-label="Crunch Fitness — home"
      className={cn("inline-flex shrink-0 items-center hover:text-current", className)}
    >
      {mark}
    </Link>
  );
}
