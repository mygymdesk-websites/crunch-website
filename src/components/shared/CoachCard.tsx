import { CoverImage } from "@/components/ui/CoverImage";
import { cn } from "@/lib/cn";
import type { Trainer } from "@/lib/trainers";

/**
 * Coach card from the Home / About / Branch / PT boards: 4:5 photo (cream
 * slot when there is none yet), name, "role · gym", and the optional
 * "Ask me about" line.
 *
 * Shared on purpose: the client asked for class cards and coach cards to
 * match wherever a coach appears.
 */
export function CoachCard({
  coach,
  gymName,
  className,
  extra,
}: {
  coach: Trainer;
  /** The coach's gym short name, resolved by the caller from location_id. */
  gymName?: string | null;
  className?: string;
  /** Optional slot under the role line (PT level, sessions…). */
  extra?: React.ReactNode;
}) {
  const roleLine = [coach.role, gymName].filter(Boolean).join(" · ");
  return (
    <article className={cn("rounded-card border border-card-line bg-white p-3.5", className)}>
      <div className="aspect-[4/5] overflow-hidden rounded-[16px] bg-cream">
        {coach.image_url ? (
          <CoverImage
            src={coach.image_url}
            alt={coach.name}
            className="h-full w-full"
          />
        ) : (
          <div
            role="img"
            aria-label={`${coach.name} — photo coming soon`}
            className="grid h-full w-full place-items-center text-[12px] text-muted"
          >
            Photo coming soon
          </div>
        )}
      </div>
      <div className="px-1.5 pb-1 pt-3">
        <h3 className="m-0 font-display text-[22px] font-bold uppercase leading-tight">{coach.name}</h3>
        {roleLine ? <p className="m-0 text-[13px] text-muted">{roleLine}</p> : null}
        {extra}
        {coach.ask_me_about ? (
          <p className="m-0 mt-2.5 rounded-[12px] bg-cream px-3 py-2.5 text-[13px]">
            Ask me about: {coach.ask_me_about}
          </p>
        ) : null}
      </div>
    </article>
  );
}
