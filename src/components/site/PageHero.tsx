import type { ReactNode } from "react";

import { Breadcrumbs, Container, Eyebrow, GhostText, Heading } from "@/components/ui/Primitives";

/**
 * The V2 inner-page intro: real breadcrumbs ("Home / Memberships", never
 * "/ /about"), red eyebrow, 72 px display H1, muted lead. White ground, no
 * band — the boards open straight onto the page.
 *
 * `crumbs` lists everything after "Home"; the last item is the current page.
 * `ghost` sets an outlined word behind the title (Classes: "MOVE").
 */
export function PageHero({
  eyebrow,
  title,
  intro,
  crumbs,
  breadcrumb,
  meta,
  ghost,
  children,
  headingWidth,
  size = "page",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  crumbs?: Array<{ label: string; href?: string }>;
  /** @deprecated V1 prop: a single trailing label. Prefer `crumbs`. */
  breadcrumb?: string;
  meta?: ReactNode;
  ghost?: string;
  /** Extra content under the lead (buttons, chips). */
  children?: ReactNode;
  headingWidth?: string;
  size?: "page" | "section" | "hero";
}) {
  const trail =
    crumbs ??
    (breadcrumb
      ? [{ label: breadcrumb.replace(/^\/+/, "").replace(/(^|[-/])\w/g, (m) => m.toUpperCase()).replace(/[-/]/g, " ") }]
      : []);

  return (
    <section className="relative overflow-hidden bg-white">
      {ghost ? (
        <GhostText className="right-[-40px] top-2.5 text-[clamp(110px,16vw,200px)]">{ghost}</GhostText>
      ) : null}
      {trail.length ? (
        <Container className="relative pt-6">
          <Breadcrumbs items={trail} />
        </Container>
      ) : null}
      <Container className="relative pb-8 pt-10">
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <Heading as="h1" size={size} style={headingWidth ? { maxWidth: headingWidth } : undefined}>
          {title}
        </Heading>
        {intro ? (
          <p className="m-0 mt-3.5 max-w-[680px] text-[17px] leading-[1.55] text-muted">{intro}</p>
        ) : null}
        {meta ? <p className="m-0 mt-3 text-[13px] text-muted">{meta}</p> : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </Container>
    </section>
  );
}
