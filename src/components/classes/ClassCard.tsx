import { ButtonLink } from "@/components/ui/Button";
import { SweatDots } from "@/components/ui/Primitives";
import { formatDuration, formatINR } from "@/lib/format";
import type { MgdClassType } from "@/lib/mgd/types";
import { categoryStyle, sweatLabel } from "@/lib/schedule";

import { sportKey } from "./schedule-view";

/**
 * A class-type card (Classes board §2): tinted header with the category chip,
 * an outlined category word and the class name; then the blurb, three cream
 * stat boxes, "Coach" + "When" summarised from this gym's timetable, and
 * "See times" / "Try it free".
 *
 * The board's "Class photo" slot is left out on purpose: MyGymDesk has no
 * class photo field yet and the client asked for no striped placeholders.
 * Every stat box hides when its value is missing (price 0 = "not set" in the
 * MyGymDesk contract, never "free").
 */
export function ClassCard({
  classType,
  when = [],
  coaches = [],
  dropIn,
  headingLevel = "h3",
}: {
  classType: MgdClassType;
  /** "Mon, Wed, Fri · 08:00" groups, from the gym's sessions. */
  when?: string[];
  coaches?: string[];
  /** Drop-in price; defaults to the class type's own price. */
  dropIn?: number;
  headingLevel?: "h2" | "h3";
}) {
  const style = categoryStyle(classType.sport);
  const price = dropIn ?? classType.priceNonMember;
  const Heading = headingLevel;

  const stats: Array<{ label: string; value: React.ReactNode }> = [
    {
      label: "Sweat level",
      value: (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <SweatDots level={classType.intensity} label={false} />
          <strong>{sweatLabel(classType.intensity)}</strong>
        </span>
      ),
    },
  ];
  if (classType.durationMin > 0) {
    stats.push({ label: "Length", value: <strong>{formatDuration(classType.durationMin)}</strong> });
  }
  if (price > 0) {
    stats.push({ label: "Drop-in", value: <strong>{formatINR(price)}</strong> });
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-card border border-card-line bg-white">
      <div
        className="relative flex min-h-[200px] flex-col justify-between gap-10 overflow-hidden px-[22px] pb-6 pt-[22px] sm:min-h-[220px]"
        style={{ background: style.bg }}
      >
        <span
          className="relative inline-flex w-fit items-center rounded-pill bg-white px-3 py-1.5 text-[12px] font-semibold uppercase tracking-[.08em]"
          style={{ color: style.fg }}
        >
          {style.label}
        </span>
        <div
          aria-hidden="true"
          className="ghost-text absolute -bottom-3.5 -right-2.5 text-[72px] sm:text-[96px]"
          style={{ WebkitTextStroke: "1.5px rgba(16,16,19,.12)" }}
        >
          {style.label}
        </div>
        <Heading className="relative m-0 max-w-[85%] font-display text-[30px] font-bold uppercase leading-[1.02] tracking-[.01em] text-ink sm:text-[36px]">
          {classType.name}
        </Heading>
      </div>

      <div className="@container flex flex-1 flex-col gap-3.5 px-[22px] py-5">
        {classType.description ? (
          <p className="m-0 text-[15px] leading-[1.55]">{classType.description}</p>
        ) : null}

        <dl
          className="m-0 grid gap-2 text-[12px]"
          style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
        >
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-[12px] bg-cream p-2.5">
              <dt className="mb-1 text-muted">{stat.label}</dt>
              <dd className="m-0 text-[13px]">{stat.value}</dd>
            </div>
          ))}
        </dl>

        {coaches.length || when.length ? (
          <dl className="m-0 grid gap-1 text-[14px]">
            {coaches.length ? (
              <div className="flex flex-wrap gap-x-1.5">
                <dt className="text-muted">Coach</dt>
                <dd className="m-0 font-bold">{coaches.join(" · ")}</dd>
              </div>
            ) : null}
            {when.length ? (
              <div className="flex flex-wrap gap-x-1.5">
                <dt className="text-muted">When</dt>
                <dd className="m-0 font-bold">
                  {when.map((group, i) => (
                    <span key={group} className="whitespace-nowrap">
                      {group}
                      {i < when.length - 1 ? "; " : ""}
                    </span>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        <div className="mt-auto grid gap-2.5 pt-1 @sm:grid-cols-2">
          <ButtonLink
            href={`/timetable?type=${encodeURIComponent(sportKey(classType.sport))}`}
            variant="ink"
            aria-label={`See times for ${classType.name}`}
          >
            See times
          </ButtonLink>
          <ButtonLink
            href={`/free-trial?class=${encodeURIComponent(classType.name)}`}
            variant="outline"
            aria-label={`Try ${classType.name} free`}
          >
            Try it free
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}
