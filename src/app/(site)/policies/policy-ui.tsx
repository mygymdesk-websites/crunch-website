import Link from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { Eyebrow } from "@/components/ui/Primitives";
import { POLICY_DOCS, sectionId, type PolicyDoc } from "@/content/policies";
import { cn } from "@/lib/cn";
import { pad2 } from "@/lib/format";
import { LEGAL } from "@/lib/site";

/**
 * Pieces of the policy template (board 15). Colocated with the route because
 * nothing else renders policies.
 */

/** "Applies to both Crunch Fitness gyms", from the live location count. */
export function appliesTo(count: number): string {
  if (count <= 1) return "Applies to Crunch Fitness";
  if (count === 2) return "Applies to both Crunch Fitness gyms";
  return `Applies to all ${count} Crunch Fitness gyms`;
}

/**
 * Side nav: every policy (current one in the ink pill) + "On this page" from
 * the H2s. Sticky beside the article on desktop, stacked above it on mobile,
 * and left out of print — a printed policy wants the text, not the links.
 */
export function PolicyNav({ doc }: { doc: PolicyDoc }) {
  return (
    // The 4px padding/negative margin keeps link focus rings clear of the
    // scroll container's clip edge.
    <aside className="w-full shrink-0 lg:sticky lg:top-6 lg:-m-1 lg:max-h-[calc(100vh-48px)] lg:w-[288px] lg:overflow-y-auto lg:p-1 print:hidden">
      <nav aria-label="All policies">
        <Eyebrow as="div">All policies</Eyebrow>
        <ul className="m-0 list-none p-0">
          {POLICY_DOCS.map((entry) => {
            const current = entry.slug === doc.slug;
            return (
              <li key={entry.slug}>
                <Link
                  href={`/policies/${entry.slug}`}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "block rounded-lg px-3 py-2.5 text-[15px] font-semibold leading-[1.45] no-underline transition-colors duration-150",
                    current
                      ? "bg-ink text-white hover:text-white"
                      : "text-ink hover:bg-surface2",
                  )}
                >
                  {entry.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="On this page" className="mt-7">
        <Eyebrow as="div">On this page</Eyebrow>
        <ol className="m-0 list-none p-0">
          {doc.sections.map((section, index) => (
            <li key={section.title}>
              <a
                href={`#${sectionId(index)}`}
                className="block rounded-lg px-3 py-2.5 text-[14px] leading-[1.45] text-ink no-underline hover:bg-surface2 hover:text-accent-text lg:py-1.5"
              >
                {pad2(index + 1)}. {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </aside>
  );
}

/** The numbered sections. Ids are `s1`, `s2`… for deep links (#s4). */
export function PolicyArticle({ doc }: { doc: PolicyDoc }) {
  return (
    <article className="w-full min-w-0 max-w-[780px] text-[16px] leading-[1.7] text-ink lg:flex-1 print:max-w-none">
      {doc.sections.map((section, index) => {
        const id = sectionId(index);
        return (
          <section
            key={section.title}
            id={id}
            aria-labelledby={`${id}-title`}
            className="scroll-mt-6 border-b border-line py-7 first:pt-0 print:break-inside-avoid"
          >
            <h2
              id={`${id}-title`}
              className="m-0 mb-2.5 font-display font-bold uppercase leading-[1.08] tracking-[.01em] print:break-after-avoid"
              style={{ fontSize: "clamp(23px, 2.4vw, 28px)" }}
            >
              <span className="text-accent">{pad2(index + 1)}</span>{" "}
              {section.title}
            </h2>

            {section.paragraphs.map((paragraph, i) => (
              <p key={i} className="m-0 mb-2.5 last:mb-0">
                {paragraph}
              </p>
            ))}

            {section.list ? (
              <ul className="m-0 mt-1 list-disc pl-5">
                {section.list.map((item, i) => (
                  <li key={i} className="my-1 pl-0.5">
                    {item}
                  </li>
                ))}
              </ul>
            ) : null}

            {section.note ? (
              <div className="mt-3.5 rounded-card border border-[#FFB8A6] bg-danger-soft px-[18px] py-4">
                {section.note}
              </div>
            ) : null}
          </section>
        );
      })}

      <QuestionsCard />
    </article>
  );
}

/** "Questions about this policy?" — the panel that closes every policy. */
export function QuestionsCard({
  className,
  question = "Questions about this policy?",
}: {
  className?: string;
  question?: string;
}) {
  return (
    <div
      className={cn(
        "mt-7 flex flex-wrap items-center justify-between gap-4 rounded-card border border-card-line bg-surface2 p-5",
        className,
      )}
    >
      <p className="m-0 min-w-0 flex-[1_1_320px] text-[16px] leading-[1.6]">
        {question} Write to{" "}
        <a
          href={`mailto:${LEGAL.generalEmail}`}
          className="font-semibold text-ink underline underline-offset-2 [overflow-wrap:anywhere]"
        >
          {LEGAL.generalEmail}
        </a>{" "}
        or ask at the front desk.
      </p>
      <span className="print:hidden">
        <ButtonLink href="/contact" variant="ink">
          Contact us
        </ButtonLink>
      </span>
    </div>
  );
}

/** One policy as a card: "Also read" and the /policies index. */
export function PolicyCard({
  doc,
  index,
  titleAs: Title = "div",
  showUpdated = false,
}: {
  doc: PolicyDoc;
  /** Show the red "01" number (index page). */
  index?: number;
  titleAs?: "div" | "h2" | "h3";
  showUpdated?: boolean;
}) {
  return (
    <Link
      href={`/policies/${doc.slug}`}
      className="group flex h-full flex-col rounded-card border border-card-line bg-white p-[22px] text-ink no-underline transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-ink hover:text-ink"
    >
      <Title className="m-0 font-display text-[22px] font-bold uppercase leading-[1.05] tracking-[.01em]">
        {typeof index === "number" ? (
          <span className="text-accent">{pad2(index + 1)} </span>
        ) : null}
        {doc.title}
      </Title>
      <span className="mt-1.5 block text-[14px] leading-[1.55] text-muted">
        {doc.blurb}
      </span>
      {showUpdated ? (
        <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-[13px] text-muted">
          <span>Last updated {doc.updated}</span>
          <span className="font-bold uppercase tracking-[.1em] text-ink">
            Read <span aria-hidden="true" className="inline-block transition-transform duration-200 group-hover:translate-x-1">→</span>
          </span>
        </span>
      ) : null}
    </Link>
  );
}
