import type { Metadata } from "next";
import { cookies } from "next/headers";

import { FreeTrialForm } from "@/components/trial/FreeTrialForm";
import { currentTimeMs } from "@/components/trial/slots";
import { CheckIcon } from "@/components/ui/Icons";
import { Container, Eyebrow } from "@/components/ui/Primitives";
import { getClassCatalog } from "@/lib/content";
import { publicClassTypes } from "@/lib/schedule";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { getLocations, resolveLocation } from "@/lib/site-settings";
import type { SiteLocation } from "@/lib/supabase/types";

export const metadata: Metadata = {
  title: "Free trial",
  description:
    "Your first session is on us. Pick a gym, a day and a time; a coach shows you around and takes you through a short workout. No card needed.",
  alternates: { canonical: "/free-trial" },
};

const EXPECT = [
  "A 10-minute tour of the floor, classes and sauna",
  "A short coached workout at your level",
  "A BCA body-composition scan",
  "Plan prices with no pressure to sign up that day",
  "Bring clean indoor shoes, a towel and water",
];

/**
 * `?class=HIIT` (from a class card or an ad) prefills the goal and the lead
 * message — but only with a real class name, so a crafted link cannot put
 * arbitrary text on the page. If the catalogue is unreachable, a plain
 * class-like name is accepted rather than dropping a genuine link.
 */
async function requestedClassFrom(
  raw: string | string[] | undefined,
  location: SiteLocation,
): Promise<string | null> {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.replace(/\s+/g, " ").trim();
  if (!value) return null;
  const { data, degraded } = await getClassCatalog(location);
  const match = publicClassTypes(data).find(
    (c) => c.name.trim().toLowerCase() === value.toLowerCase(),
  );
  if (match) return match.name.trim();
  return degraded && /^[\p{L}\p{N} &'’-]{2,40}$/u.test(value) ? value : null;
}

export default async function FreeTrialPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, cookieStore, locations] = await Promise.all([
    searchParams,
    cookies(),
    getLocations(),
  ]);
  const location = await resolveLocation(cookieStore.get(LOCATION_STORAGE_KEY)?.value);
  const requestedClass = await requestedClassFrom(params.class, location);
  const where = locations.length === 2 ? "at either gym" : locations.length > 2 ? "at any of our gyms" : "";

  return (
    <>
      <section className="bg-accent text-ink">
        <Container className="pb-12 pt-14">
          <p className="m-0 mb-2.5 text-[12px] font-bold uppercase tracking-[.14em] text-ink">
            Free trial
          </p>
          <h1 className="m-0 font-display text-[clamp(48px,7vw,80px)] font-bold uppercase leading-[1] tracking-[.01em]">
            Your first session
            <br />
            is on us.
          </h1>
          <p className="m-0 mt-3.5 max-w-[560px] text-[17px] leading-[1.55]">
            One free trial per person{where ? `, ${where}` : ""}. No card needed. A coach shows
            you around and takes you through a short workout.
          </p>
        </Container>
      </section>

      <Container className="grid items-start gap-10 pb-[72px] pt-14 lg:grid-cols-2">
        <div className="min-w-0 rounded-card border border-card-line bg-white p-5 sm:p-7">
          <FreeTrialForm initialNow={currentTimeMs()} requestedClass={requestedClass} />
        </div>

        <div className="min-w-0">
          <h2 className="m-0 font-display text-[clamp(28px,3vw,36px)] font-bold uppercase leading-[1.02] tracking-[.01em]">
            What to expect
          </h2>
          <ul className="m-0 mb-7 mt-[18px] grid list-none gap-2.5 p-0 text-[16px]">
            {EXPECT.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckIcon size={16} strokeWidth={2.6} className="mt-1 shrink-0 text-accent-text" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="rounded-card border border-card-line bg-surface2 p-6">
            <Eyebrow>After booking</Eyebrow>
            <p className="m-0">
              The front desk confirms your time on WhatsApp, or calls you to fix one that
              suits. Nothing is charged.
            </p>
          </div>
        </div>
      </Container>
    </>
  );
}
