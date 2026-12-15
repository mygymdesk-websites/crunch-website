"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useCart } from "@/components/providers/CartProvider";
import { useLocation } from "@/components/providers/LocationProvider";
import { ButtonLink } from "@/components/ui/Button";
import { CartIcon, CloseIcon, MenuIcon, PinIcon, UserIcon } from "@/components/ui/Icons";
import { Sticker } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";
import { formatPhone } from "@/lib/format";
import { telLink, whatsappLink } from "@/lib/location-format";
import { NAV_LINKS } from "@/lib/site";
import { LocationMenu } from "./LocationMenu";

/** Open/closed line for the ink top bar, computed on the server in IST. */
export interface HeaderStatus {
  open: boolean;
  /** "closes 23:00" / "opens 05:30 tomorrow" */
  detail: string;
}

/** One "Up next" ticker entry, already formatted on the server. */
export interface TickerItem {
  key: string;
  name: string;
  coach: string;
  when: string;
  spots?: string;
}

/**
 * The V2 site header (every page): ink top bar with the selected gym's open
 * status and contact links, the main bar (wordmark, seven nav links, gym
 * pill, account, cart, Join now) and the cream "Up next" ticker.
 *
 * Below 1280 px the nav moves into a full-height sheet from the right; the gym
 * pill stays visible in the bar, as the Mobile board specifies.
 */
export function Header({
  status,
  upNext,
}: {
  status: HeaderStatus | null;
  upNext: TickerItem[];
}) {
  const pathname = usePathname();
  const { location } = useLocation();
  const { count, hydrated } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  // Lock the page behind the open sheet and close it on Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const wa = location ? whatsappLink(location) : null;
  const cartLabel = `Cart${hydrated && count > 0 ? `, ${count} item${count === 1 ? "" : "s"}` : ""}`;

  return (
    <header data-site-header className="relative z-[60]">
      {/* Ink top bar */}
      <div className="bg-ink text-[12px] text-white">
        <div className="mx-auto flex min-h-9 w-full max-w-content items-center justify-between gap-x-5 gap-y-1 px-4 py-1.5 sm:px-8">
          {location ? (
            <span className="flex min-w-0 items-center gap-2">
              <PinIcon className="hidden shrink-0 sm:block" />
              <span className="truncate">
                <span className="hidden sm:inline">{location.name}</span>
                <span className="sm:hidden">{location.short_name}</span>
                {status ? (
                  <>
                    {" · "}
                    <span className={status.open ? "text-ok-on-ink" : "text-[#FFB199]"}>
                      {status.open ? "Open now" : "Closed"}
                    </span>
                    {` · ${status.detail}`}
                  </>
                ) : null}
              </span>
            </span>
          ) : (
            <span />
          )}
          {location ? (
            <span className="hidden shrink-0 gap-[18px] sm:flex">
              <a href={telLink(location)} className="text-white hover:text-white hover:underline">
                {formatPhone(location.phone)}
              </a>
              {wa ? (
                <a
                  href={wa}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="text-white hover:text-white hover:underline"
                >
                  WhatsApp
                </a>
              ) : null}
            </span>
          ) : null}
        </div>
      </div>

      {/* Main bar */}
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex min-h-[68px] w-full max-w-content items-center justify-between gap-x-6 px-4 sm:px-8 min-[1280px]:min-h-[76px]">
          <Logo />

          <nav
            aria-label="Main"
            className="hidden items-center gap-x-[22px] min-[1280px]:flex"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap py-1.5 text-[12px] font-semibold uppercase tracking-[.08em] text-ink",
                  "border-b-2 border-transparent hover:border-accent hover:text-ink",
                  isActive(link.href) && "border-accent",
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <LocationMenu />
            <Link
              href="/account"
              aria-label="Member login"
              className="hidden h-11 w-11 items-center justify-center rounded-full border border-line text-ink hover:border-ink hover:text-ink min-[1280px]:inline-flex"
            >
              <UserIcon />
            </Link>
            <Link
              href="/cart"
              aria-label={cartLabel}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border-line text-ink hover:text-ink min-[1280px]:border"
            >
              <CartIcon />
              {hydrated && count > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-pill bg-accent px-1 text-[10px] font-bold text-accent-ink">
                  {count}
                </span>
              ) : null}
            </Link>
            {/* Wrapped: `cn` does not resolve class conflicts, so responsive
                display lives on a wrapper rather than fighting inline-flex. */}
            <span className="hidden min-[1280px]:block">
              <ButtonLink href="/memberships" size="sm">
                Join now
              </ButtonLink>
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border-0 bg-transparent text-ink min-[1280px]:hidden"
            >
              <MenuIcon />
            </button>
          </div>
        </div>
      </div>

      {/* Up next ticker — same schedule data on every page */}
      {upNext.length > 0 ? (
        <div className="overflow-hidden border-b border-cream-line bg-cream text-[13px]" data-no-print>
          <div className="no-scrollbar mx-auto flex min-h-10 w-full max-w-content items-center gap-x-7 overflow-x-auto whitespace-nowrap px-4 sm:px-8">
            <Sticker className="shrink-0 !px-2.5 !py-1 !text-[11px]" style={{ boxShadow: "2px 2px 0 #101013" }}>
              Up next
            </Sticker>
            {upNext.map((item, i) => (
              <span key={item.key} className="flex items-center gap-x-7">
                {i > 0 ? (
                  <span aria-hidden="true" className="text-muted">
                    •
                  </span>
                ) : null}
                <Link href="/timetable" className="text-ink hover:text-ink hover:underline">
                  <strong>{item.name}</strong>
                  {item.coach ? ` with ${item.coach}` : ""} · {item.when}
                  {item.spots ? ` · ${item.spots}` : ""}
                </Link>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} isActive={isActive} />
    </header>
  );
}

function Logo() {
  return (
    <Link
      href="/"
      aria-label="Crunch Fitness — home"
      className="shrink-0 font-display text-[24px] font-bold uppercase leading-none tracking-[.01em] text-ink hover:text-ink sm:text-[28px]"
    >
      Crunch<span className="text-accent">.</span>
    </Link>
  );
}

/** Full-height sheet from the right (Mobile board, note 1). */
function MobileMenu({
  open,
  onClose,
  isActive,
}: {
  open: boolean;
  onClose: () => void;
  isActive: (href: string) => boolean;
}) {
  return (
    <div
      id="site-menu"
      className={cn("fixed inset-0 z-[120] min-[1280px]:hidden", open ? "visible" : "invisible")}
      aria-hidden={!open}
    >
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label="Close menu"
        onClick={onClose}
        className={cn(
          "absolute inset-0 cursor-default border-0 bg-ink/40 transition-opacity",
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={cn(
          "absolute right-0 top-0 flex h-full w-[min(360px,88vw)] flex-col bg-white shadow-menu transition-transform duration-300",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <span className="font-display text-[24px] font-bold uppercase">
            Crunch<span className="text-accent">.</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
            aria-label="Close menu"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center border-0 bg-transparent text-ink"
          >
            <CloseIcon />
          </button>
        </div>
        <nav aria-label="Menu" className="flex-1 overflow-y-auto px-5 py-2">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={onClose}
              tabIndex={open ? 0 : -1}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={cn(
                "block border-b border-line py-3.5 font-display text-[26px] font-bold uppercase leading-none text-ink hover:text-accent-text",
                isActive(link.href) && "text-accent-text",
              )}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/account"
            onClick={onClose}
            tabIndex={open ? 0 : -1}
            className="mt-2 flex items-center gap-2 py-3 text-[15px] font-semibold text-ink"
          >
            <UserIcon size={18} /> Member login
          </Link>
        </nav>
        <div className="grid grid-cols-2 gap-2.5 border-t border-line p-4">
          <ButtonLink href="/free-trial" onClick={onClose} tabIndex={open ? 0 : -1}>
            Try it free
          </ButtonLink>
          <ButtonLink href="/memberships" variant="outline" onClick={onClose} tabIndex={open ? 0 : -1}>
            Plans
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
