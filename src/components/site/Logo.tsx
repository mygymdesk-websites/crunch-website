import Link from "next/link";

import { cn } from "@/lib/cn";

/**
 * The Crunch Fitness logo — the client's own artwork (fist bump, "CRUNCH"
 * in orange, "FITNESS" under it), supplied as "Crunch Logo white.png" (for
 * light grounds) and "Crunch Logo Black.png" (for dark grounds).
 *
 * Files in /public/brand (built by trimming/recolouring the client PNG, see
 * HANDOFF.md):
 *   crunch-logo[-sm].webp       black linework, for white grounds
 *   crunch-logo-dark[-sm].webp  white linework, transparent, for the ink band
 *
 * `onInk` always uses the dark-ground file (footer). Otherwise the light file
 * shows, and the admin's dark theme swaps to the dark file in CSS
 * (`[data-theme="dark"]`), so neither theme needs JavaScript.
 */
const SIZES = {
  header: "h-[50px] sm:h-[62px]",
  menu: "h-[44px]",
  footer: "h-[96px] sm:h-[108px]",
  admin: "h-[42px]",
  auth: "h-[88px]",
} as const;

// Intrinsic ratio of the artwork (430 × 360).
const RATIO = 430 / 360;

export function Logo({
  size = "header",
  className,
  href = "/",
  onInk = false,
  priority = false,
}: {
  size?: keyof typeof SIZES;
  className?: string;
  href?: string | null;
  /** On the ink band: always the white-linework file. */
  onInk?: boolean;
  /** Above the fold: load eagerly. */
  priority?: boolean;
}) {
  const big = size === "footer";
  const light = big ? "/brand/crunch-logo.webp" : "/brand/crunch-logo-sm.webp";
  const dark = big ? "/brand/crunch-logo-dark.webp" : "/brand/crunch-logo-dark-sm.webp";
  const img = (src: string, extra?: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      width={Math.round(360 * RATIO)}
      height={360}
      alt=""
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={cn("block w-auto", SIZES[size], extra)}
    />
  );

  const mark = onInk ? (
    img(dark)
  ) : (
    <>
      {img(light, "logo-light")}
      {img(dark, "logo-dark")}
    </>
  );

  if (!href) {
    return (
      <span role="img" aria-label="Crunch Fitness" className={cn("inline-flex shrink-0", className)}>
        {mark}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label="Crunch Fitness — home"
      className={cn("inline-flex shrink-0 items-center", className)}
    >
      {mark}
    </Link>
  );
}
