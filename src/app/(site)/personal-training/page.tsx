import type { Metadata } from "next";
import { cookies } from "next/headers";

import { PurchaseProvider } from "@/components/memberships/PurchaseProvider";
import { PtConsultForm } from "@/components/pt/PtConsultForm";
import { PtHowItWorks, PtPackages } from "@/components/pt/PtPackages";
import { ptPackages } from "@/components/pt/pt-packages";
import { CoachCard } from "@/components/shared/CoachCard";
import { PageHero } from "@/components/site/PageHero";
import { Container, Eyebrow, Heading } from "@/components/ui/Primitives";
import { getPlans, getPtPlans } from "@/lib/content";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { resolveLocation } from "@/lib/site-settings";
import { getTrainers } from "@/lib/trainers";

export const metadata: Metadata = {
  title: "Personal training",
  description:
    "One-to-one coaching with a certified coach at Crunch Fitness. Book a free consult: a coach calls you, asks about your goals and injuries, and suggests where to start.",
  alternates: { canonical: "/personal-training" },
};

export const revalidate = 900;

export default async function PersonalTrainingPage() {
  const cookieStore = await cookies();
  const location = await resolveLocation(cookieStore.get(LOCATION_STORAGE_KEY)?.value);

  // Both readers split the same cached response; PT packages are filtered by
  // NAME (see `isPtPackage`), never taken from getPtPlans() wholesale.
  const [plansRes, packagesRes, trainers] = await Promise.all([
    getPlans(location),
    getPtPlans(location),
    getTrainers(),
  ]);
  const packages = ptPackages([...plansRes.data, ...packagesRes.data]);
  const coaches = trainers.filter((t) => t.location_id === location.id).slice(0, 4);
  const hasPackages = packages.length > 0;

  return (
    <PurchaseProvider>
      <PageHero
        eyebrow={`Personal training · ${location.short_name}`}
        title="Your coach. Your plan. Your pace."
        intro={
          // The board's "Twelve sessions a month" is a PT-validity claim the
          // client marked CONFLICT, so it is left out.
          hasPackages
            ? "One-to-one sessions with a certified coach. Paid at the front desk or online; never to the trainer directly."
            : "One-to-one sessions with a certified coach. Paid at the front desk; never to the trainer directly."
        }
      />

      {hasPackages ? <PtPackages packages={packages} /> : null}

      <PtHowItWorks />

      {coaches.length > 0 ? (
        <section aria-labelledby="pt-coaches-title">
          <Container className="pb-4 pt-14">
            <div className="mb-7">
              <Eyebrow>Coaches</Eyebrow>
              <Heading id="pt-coaches-title">Coaches at {location.short_name}</Heading>
            </div>
            {/* Mobile: a sideways row with the next card peeking. */}
            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {coaches.map((coach) => (
                <CoachCard
                  key={coach.id}
                  coach={coach}
                  gymName={location.short_name}
                  className="w-[72%] shrink-0 snap-start sm:w-auto"
                  extra={
                    coach.pt_level ? (
                      <p className="m-0 mt-1 text-[13px] font-semibold">PT level: {coach.pt_level}</p>
                    ) : null
                  }
                />
              ))}
            </div>
          </Container>
        </section>
      ) : null}

      <section id="consult" aria-labelledby="consult-title" className="mt-14 scroll-mt-24 bg-surface2">
        <Container className="grid gap-10 pb-16 pt-14 lg:grid-cols-2">
          <div className="min-w-0">
            <Eyebrow>Free consult</Eyebrow>
            <Heading id="consult-title" className="!text-[clamp(32px,4.6vw,44px)]">
              {hasPackages ? "Not sure which level?" : "Start with a free consult"}
            </Heading>
            <p className="m-0 mt-3 max-w-[52ch] text-muted">
              Leave your number. A coach calls you, asks about goals and injuries, and
              suggests {hasPackages ? "a level" : "where to start"}.
            </p>
          </div>
          <div className="relative min-w-0 rounded-card border border-card-line bg-white p-6 sm:p-[26px]">
            <PtConsultForm />
          </div>
        </Container>
      </section>
    </PurchaseProvider>
  );
}
