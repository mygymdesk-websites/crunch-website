import type { Metadata } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { Card, Container, Eyebrow, Heading } from "@/components/ui/Primitives";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/** Where a lost visitor most likely meant to go. Static routes only. */
const ELSEWHERE = [
  { href: "/classes", label: "Classes", note: "Every class, explained" },
  { href: "/memberships", label: "Memberships", note: "Plans and prices" },
  { href: "/personal-training", label: "Personal training", note: "One-to-one with a coach" },
  { href: "/shop", label: "Shop", note: "Buy from the gym online" },
  { href: "/contact", label: "Contact", note: "Phone, WhatsApp, directions" },
] as const;

/**
 * Board 16, card 1 — "404 · Wrong rack." Also what an inactive or unknown gym
 * slug renders (`/[branch]` calls `notFound()`), and every unmatched URL via
 * the `[...notFound]` catch-all.
 */
export default function NotFound() {
  return (
    <Container className="pb-[clamp(64px,9vw,104px)] pt-[clamp(40px,6vw,72px)]">
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
        <div className="min-w-0">
          <Eyebrow>Page not found</Eyebrow>
          <p
            aria-hidden="true"
            className="m-0 font-display text-[clamp(120px,20vw,200px)] font-bold leading-[.9] tracking-[.01em] text-accent"
          >
            404
          </p>
          <Heading
            as="h1"
            size="section"
            className="mt-3"
            style={{ fontSize: "clamp(32px, 4vw, 44px)" }}
          >
            <span className="sr-only">404: </span>Wrong rack.
          </Heading>
          <p className="m-0 mt-3 max-w-[46ch] text-[17px] leading-[1.55] text-muted">
            That page isn&rsquo;t here. Try the timetable or head home.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink href="/">Home</ButtonLink>
            <ButtonLink href="/timetable" variant="outline">
              Timetable
            </ButtonLink>
          </div>
        </div>

        <Card className="p-7">
          <Eyebrow as="div">Or try one of these</Eyebrow>
          <nav aria-label="Popular pages">
            <ul className="m-0 mt-1 list-none p-0">
              {ELSEWHERE.map((link) => (
                <li key={link.href} className="border-b border-line last:border-b-0">
                  <Link
                    href={link.href}
                    className="group flex min-h-[56px] items-center justify-between gap-4 py-2.5 text-ink"
                  >
                    <span className="min-w-0">
                      <span className="block font-display text-[19px] font-bold uppercase leading-[1.1] tracking-[.01em]">
                        {link.label}
                      </span>
                      <span className="block text-[13px] text-muted">{link.note}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[18px] transition-transform duration-200 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Card>
      </div>
    </Container>
  );
}
