import type { Metadata } from "next";

import { ContactAside } from "@/components/contact/ContactAside";
import { ContactFaq } from "@/components/contact/ContactFaq";
import { ContactForm } from "@/components/contact/ContactForm";
import { LocationCards } from "@/components/contact/LocationCards";
import { countWord } from "@/components/places/place-format";
import { PageHero } from "@/components/site/PageHero";
import { Container, Section, SectionHeader } from "@/components/ui/Primitives";
import { getLocations } from "@/lib/site-settings";

/** Contact — the client's Contact board (13). */

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Call, WhatsApp or drop into Crunch Fitness. Someone is at the desk during all opening hours; WhatsApp is usually the fastest way to reach us.",
  alternates: { canonical: "/contact" },
};

export const revalidate = 3600;

export default async function ContactPage() {
  const locations = await getLocations();
  const n = locations.length;

  return (
    <>
      <PageHero
        crumbs={[{ label: "Contact" }]}
        eyebrow="Contact"
        title={
          <>
            Come in, call,
            <br /> or message us
          </>
        }
        intro="Someone is at the desk during all opening hours. WhatsApp is usually the fastest way to reach us."
      />

      {/* 1–3 · Form, quick contact, opening hours */}
      <Container className="flex flex-wrap items-start gap-6 pb-14 pt-2">
        <div className="min-w-0 flex-[999_1_520px]">
          <ContactForm />
        </div>
        <div className="min-w-0 flex-[1_1_340px]">
          <ContactAside />
        </div>
      </Container>

      {/* 4 · Every gym */}
      <Section band="panel">
        <Container className="py-14">
          <SectionHeader
            eyebrow="Find us"
            title={`${countWord(n)} location${n === 1 ? "" : "s"}`}
          />
          <LocationCards />
        </Container>
      </Section>

      {/* 5 · FAQ */}
      <Container as="section" className="pb-[72px] pt-16">
        <ContactFaq />
      </Container>
    </>
  );
}
