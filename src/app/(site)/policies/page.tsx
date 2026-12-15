import type { Metadata } from "next";

import { PageHero } from "@/components/site/PageHero";
import { Container } from "@/components/ui/Primitives";
import { POLICY_DOCS } from "@/content/policies";
import { getLocations } from "@/lib/site-settings";

import { PolicyCard, QuestionsCard, appliesTo } from "./policy-ui";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Policies",
  description:
    "Refunds, gym guidelines, terms of use and privacy at Crunch Fitness, in plain language.",
  alternates: { canonical: "/policies" },
};

/** /policies — every policy as a card, in the policy template's look. */
export default async function PoliciesIndex() {
  const locations = await getLocations();

  return (
    <>
      <PageHero
        crumbs={[{ label: "Policies" }]}
        eyebrow="Policies"
        title="The small print"
        intro="Refunds, how the floor runs, the terms behind a membership, and what happens to your data. Short and in plain language."
        meta={appliesTo(locations.length)}
      />

      <Container className="pb-[72px]">
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
          {POLICY_DOCS.map((doc, index) => (
            <li key={doc.slug}>
              <PolicyCard doc={doc} index={index} titleAs="h2" showUpdated />
            </li>
          ))}
        </ul>
        <QuestionsCard question="Questions about any of these?" />
      </Container>
    </>
  );
}
