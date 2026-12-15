import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHero } from "@/components/site/PageHero";
import { Container, Eyebrow } from "@/components/ui/Primitives";
import { POLICY_DOCS, findPolicy } from "@/content/policies";
import { getLocations } from "@/lib/site-settings";

import { PolicyArticle, PolicyCard, PolicyNav, appliesTo } from "../policy-ui";

export const revalidate = 3600;

export function generateStaticParams() {
  return POLICY_DOCS.map((doc) => ({ slug: doc.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = findPolicy(slug);
  if (!doc) return { title: "Policy not found" };

  return {
    title: doc.title,
    description: doc.intro,
    alternates: { canonical: `/policies/${doc.slug}` },
  };
}

/**
 * One template for every policy (board 15): breadcrumbs "Home / Policies /
 * Gym guidelines", title block, side nav (all policies + "On this page"),
 * numbered sections with `#s1…` anchors, then "Also read" (the others).
 *
 * The PT terms page the client recommends is not here: there is no source
 * copy yet, so it is neither listed nor linked.
 */
export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = findPolicy(slug);
  if (!doc) notFound();

  const locations = await getLocations();
  const others = POLICY_DOCS.filter((d) => d.slug !== doc.slug);

  return (
    <>
      <PageHero
        crumbs={[{ label: "Policies", href: "/policies" }, { label: doc.short }]}
        eyebrow="Policies"
        title={doc.title}
        intro={doc.intro}
        meta={
          <>
            Last updated {doc.updated} · {appliesTo(locations.length)}
          </>
        }
      />

      <Container className="pb-14">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-12">
          <PolicyNav doc={doc} />
          <PolicyArticle doc={doc} />
        </div>
      </Container>

      {others.length ? (
        <Container as="section" className="pb-[72px] print:hidden">
          <Eyebrow as="div">Also read</Eyebrow>
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4 p-0">
            {others.map((entry) => (
              <li key={entry.slug}>
                <PolicyCard doc={entry} />
              </li>
            ))}
          </ul>
        </Container>
      ) : null}
    </>
  );
}
