"use client";

import { useEffect, useId, useRef, useState } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { CheckIcon, ChevronDownIcon, PinIcon } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";
import { locationHoursLine } from "@/lib/hours";

/**
 * The header gym pill ("📍 NEW DELHI ⌄") and its dropdown.
 *
 * The list is whatever `site_settings` holds; a third gym appears the moment
 * its row is inserted. Labels use `short_name` — the client's fix list notes
 * the live select cut off "Crunch Fitness, Vasant K".
 */
export function LocationMenu({
  className,
  compact = false,
}: {
  className?: string;
  /** Mobile bar: no pin icon, tighter padding. */
  compact?: boolean;
}) {
  const { locations, location, setLocationSlug, isMultiLocation } = useLocation();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!location) return null;

  const pill = (
    <span className="inline-flex items-center gap-1.5">
      {compact ? null : <PinIcon className="hidden sm:block" />}
      <span className="max-w-[12ch] truncate">{location.short_name}</span>
      {isMultiLocation ? <ChevronDownIcon /> : null}
    </span>
  );

  const pillClass = cn(
    "inline-flex min-h-10 items-center rounded-pill border border-line-strong bg-white text-[12px] font-semibold uppercase tracking-[.08em] text-ink",
    compact ? "px-3" : "px-3.5",
  );

  // One gym: the pill is a label, not a control.
  if (!isMultiLocation) {
    return <span className={cn(pillClass, className)}>{pill}</span>;
  }

  return (
    <div ref={wrapperRef} className={cn("relative shrink-0", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="listbox"
        aria-label={`Change gym, current: ${location.short_name}`}
        className={cn(pillClass, "cursor-pointer transition-colors hover:border-ink")}
      >
        {pill}
      </button>

      {open ? (
        <div
          id={menuId}
          className="absolute right-0 top-[48px] z-[80] w-[300px] overflow-hidden rounded-[16px] border border-line bg-white shadow-menu max-sm:right-[-60px]"
        >
          <div className="border-b border-line px-4 py-3 text-[11px] font-bold uppercase tracking-[.14em] text-muted">
            Choose your gym
          </div>
          <div role="listbox" aria-label="Choose your gym">
            {locations.map((option, index) => {
              const selected = option.slug === location.slug;
              return (
                <button
                  key={option.slug}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setLocationSlug(option.slug);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 border-0 px-4 py-3.5 text-left text-ink transition-colors hover:bg-surface2",
                    index < locations.length - 1 && "border-b border-line",
                    selected ? "bg-cream" : "bg-white",
                  )}
                >
                  <span className="min-w-0 flex-auto">
                    <span className="block font-display text-[18px] font-bold uppercase leading-tight">
                      {option.short_name}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-muted">
                      {option.address_line2 ?? option.city} · {locationHoursLine(option)}
                    </span>
                  </span>
                  <span aria-hidden="true" className="shrink-0 text-accent-text">
                    {selected ? <CheckIcon /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
