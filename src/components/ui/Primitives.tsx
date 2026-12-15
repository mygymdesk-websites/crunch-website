import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * The V2 template kit — the small pieces every board repeats, so their values
 * live in one place. Values are transcribed from the client's stylesheet
 * (`.eb`, `.h`, `.card`, `.chip`, `.sticker`, `.ghost`, `.stripe`, `.ph`).
 */

/** 12px / 700 / .14em / uppercase / red-text — sits above every headline. */
export function Eyebrow({
  children,
  className,
  onInk = false,
  as: Tag = "p",
}: {
  children: ReactNode;
  className?: string;
  /** On the ink band the red lightens to stay legible. */
  onInk?: boolean;
  as?: "p" | "div" | "span";
  /** @deprecated V1 prop, ignored. */
  boxed?: boolean;
}) {
  return (
    <Tag
      className={cn(
        "m-0 mb-2.5 text-[12px] font-bold uppercase tracking-[.14em]",
        onInk ? "text-accent-on-ink" : "text-accent-text",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

const HEADING_SIZES = {
  /** Home hero: 100px on the board, scaled down for small screens. */
  hero: "text-[clamp(52px,9vw,100px)] leading-[.98]",
  /** Page titles (Memberships, Classes…): 64–96 on the token sheet. */
  page: "text-[clamp(40px,6.4vw,76px)] leading-[1]",
  /** H2 40 */
  section: "text-[clamp(30px,4.4vw,40px)] leading-[1.02]",
  /** H3 22–30 */
  sub: "text-[clamp(22px,2.6vw,30px)] leading-[1.05]",
  card: "text-[22px] leading-[1.05]",
} as const;

/** Oswald 700, uppercase, .01em. `as` keeps the heading level honest. */
export function Heading({
  as: Tag = "h2",
  size = "section",
  children,
  className,
  style,
  id,
}: {
  as?: "h1" | "h2" | "h3" | "h4" | "div" | "p";
  size?: keyof typeof HEADING_SIZES;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
}) {
  return (
    <Tag
      id={id}
      style={style}
      className={cn(
        "m-0 font-display font-bold uppercase tracking-[.01em] text-current",
        HEADING_SIZES[size],
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** 1240px container, 32px side padding (20px on small phones). */
export function Container({
  children,
  className,
  id,
  as: Tag = "div",
  style,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  as?: "div" | "section" | "header" | "nav";
  style?: CSSProperties;
}) {
  return (
    <Tag
      id={id}
      style={style}
      className={cn("mx-auto w-full max-w-content px-5 sm:px-8", className)}
    >
      {children}
    </Tag>
  );
}

/** White card, warm hairline, 22px radius. `hard` adds the ink offset shadow. */
export function Card({
  children,
  className,
  hard: hardProp = false,
  featured = false,
  as: Tag = "div",
  style,
}: {
  children: ReactNode;
  className?: string;
  /** 2px ink border + 6px hard shadow — the selected / featured treatment. */
  hard?: boolean;
  /** @deprecated V1 name for `hard`. */
  featured?: boolean;
  /** @deprecated V1 prop, ignored. */
  hoverLift?: boolean;
  as?: "div" | "article" | "section" | "li" | "form";
  style?: CSSProperties;
}) {
  const hard = hardProp || featured;
  return (
    <Tag
      style={style}
      className={cn(
        "overflow-hidden rounded-card bg-surface",
        hard ? "border-2 border-ink shadow-hard" : "border border-card-line",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

/** Pill filter chip. Ink fill when on. Pass `tint` for a category colour. */
export function Chip({
  active,
  children,
  className,
  tint,
  ...rest
}: {
  active?: boolean;
  children: ReactNode;
  className?: string;
  tint?: { bg: string; fg: string };
} & React.ComponentPropsWithoutRef<"button">) {
  const tinted = tint && !active;
  return (
    <button
      type="button"
      aria-pressed={active}
      style={tinted ? { background: tint.bg, borderColor: tint.bg, color: tint.fg } : undefined}
      className={cn(
        "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-pill border px-3.5 text-[12px] font-semibold uppercase tracking-[.08em] transition-colors duration-150",
        active
          ? "border-ink bg-ink text-white"
          : "border-line-strong bg-white text-ink hover:border-ink",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** A non-interactive chip — category tags, status labels. */
export function Tag({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      style={style}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill border border-line-strong bg-white px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[.08em] text-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** "● Open now · till 23:00" and friends. */
export function StatusPill({
  tone = "ok",
  children,
  className,
}: {
  tone?: "ok" | "warn" | "danger" | "neutral";
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    ok: "border-ok-line bg-ok-soft text-ok-ink",
    warn: "border-[#F3DDA0] bg-warn-soft text-warn",
    danger: "border-[#FFD6CC] bg-danger-soft text-danger",
    neutral: "border-line-strong bg-white text-ink",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-pill border px-3 text-[12px] font-semibold uppercase tracking-[.08em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Tilted orange label with a hard ink shadow. */
export function Sticker({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span className={cn("sticker", className)} style={style}>
      {children}
    </span>
  );
}

/** The red/orange hazard stripe between bands. */
export function StripeBand({ thick = false }: { thick?: boolean }) {
  return <div aria-hidden="true" className={cn("stripe-band", thick ? "h-3" : "h-2.5")} />;
}

/** Outlined display word behind a band. Decorative only. */
export function GhostText({
  children,
  className,
  onInk = false,
  style,
}: {
  children: ReactNode;
  className?: string;
  onInk?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={cn("ghost-text absolute", onInk && "ghost-text--on-ink", className)}
    >
      {children}
    </div>
  );
}

/** Underlined uppercase link with an arrow ("FULL TIMETABLE →"). */
export function ArrowLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "whitespace-nowrap text-[13px] font-bold uppercase tracking-[.1em] text-ink underline underline-offset-4 hover:text-accent-hover",
        className,
      )}
    >
      {children} <span aria-hidden="true">→</span>
    </Link>
  );
}

/**
 * Section header row: eyebrow + H2 on the left, a link or a note on the right,
 * bottom-aligned — the pattern every board uses.
 */
export function SectionHeader({
  eyebrow,
  title,
  aside,
  as = "h2",
  className,
  onInk = false,
  id,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  aside?: ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
  onInk?: boolean;
  id?: string;
}) {
  return (
    <div
      className={cn(
        "mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow ? <Eyebrow onInk={onInk}>{eyebrow}</Eyebrow> : null}
        <Heading as={as} size="section" id={id}>
          {title}
        </Heading>
      </div>
      {aside ? (
        <div className={cn("text-[14px]", onInk ? "text-ink-text" : "text-muted")}>{aside}</div>
      ) : null}
    </div>
  );
}

/** Three dots, filled to the MyGymDesk intensity (1–3). */
export function SweatDots({
  level,
  className,
  label = true,
}: {
  level: number;
  className?: string;
  label?: boolean;
}) {
  const n = Math.max(1, Math.min(3, Math.round(level || 1)));
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[13px]", className)}>
      {label ? <span>Sweat</span> : null}
      <span
        role="img"
        aria-label={`Sweat level ${n} of 3`}
        className="inline-flex gap-[3px]"
      >
        {[1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "block h-2 w-2 rounded-full",
              i <= n ? "bg-accent" : "bg-[#E6DCD4]",
            )}
          />
        ))}
      </span>
    </span>
  );
}

/** "Home / Memberships" — real crumbs, never "/ /about" (client fix list). */
export function Breadcrumbs({
  items,
  className,
}: {
  items: Array<{ label: string; href?: string }>;
  className?: string;
}) {
  return (
    <nav aria-label="Breadcrumb" className={cn("text-[13px] text-muted", className)}>
      <ol className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
        <li>
          <Link href="/" className="text-muted hover:text-ink">
            Home
          </Link>
        </li>
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-1.5">
            <span aria-hidden="true">/</span>
            {item.href ? (
              <Link href={item.href} className="text-muted hover:text-ink">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ink">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Missing-photo stand-in: grey diagonal stripes + a monospace label saying
 * what belongs there.
 */
export function StripedPlaceholder({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "striped-placeholder grid h-full w-full place-items-center px-3",
        className,
      )}
      role="img"
      aria-label={label}
    >
      <span className="text-center font-mono text-[11px] font-medium uppercase tracking-[.1em] text-muted">
        {label}
      </span>
    </div>
  );
}

/** Shimmering block used by every loading skeleton. */
export function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-[shimmer_1.4s_ease-in-out_infinite] rounded-[10px] bg-surface2",
        className,
      )}
    />
  );
}

/** Small uppercase flag that sits over imagery or in a card corner. */
export function Badge({
  children,
  tone = "dark",
  className,
}: {
  children: ReactNode;
  tone?: "dark" | "accent" | "muted" | "light" | "ok" | "warn";
  className?: string;
}) {
  const tones = {
    dark: "bg-ink text-white",
    accent: "bg-accent text-accent-ink",
    muted: "bg-surface2 text-muted",
    light: "bg-white text-ink",
    ok: "bg-ok-soft text-ok-ink",
    warn: "bg-warn-soft text-warn",
  } as const;
  return (
    <span
      className={cn(
        "inline-block rounded-pill px-2.5 py-1 text-[11px] font-bold uppercase tracking-[.1em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** A full-bleed band. `cream` and `ink` are the two the boards alternate. */
export function Section({
  children,
  className,
  band,
  id,
  "aria-labelledby": labelledBy,
}: {
  children: ReactNode;
  className?: string;
  /** `surface` / `surface2` / `accent` are V1 names kept for old call sites. */
  band?: "white" | "cream" | "panel" | "ink" | "surface" | "surface2" | "accent";
  id?: string;
  "aria-labelledby"?: string;
}) {
  const bands = {
    white: "bg-white",
    cream: "bg-cream",
    panel: "bg-surface2",
    ink: "bg-ink text-white",
    surface: "bg-white",
    surface2: "bg-cream",
    accent: "bg-accent text-accent-ink",
  } as const;
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(band && bands[band], className)}
    >
      {children}
    </section>
  );
}
