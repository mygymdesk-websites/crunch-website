import type { Metadata } from "next";
import { cookies } from "next/headers";

import { ShopBrowser } from "@/components/shop/ShopBrowser";
import {
  ShopEmptyState,
  ShopGymNotSetUpState,
  ShopUnavailableState,
} from "@/components/shop/ShopStates";
import { PageHero } from "@/components/site/PageHero";
import { Card, Container, Heading } from "@/components/ui/Primitives";
import { getProducts } from "@/lib/content";
import { formatINR } from "@/lib/format";
import { SHIPPING_FLAT_RATE, publicProducts } from "@/lib/shop";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { resolveLocation } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Supplements, apparel and training gear stocked at Crunch Fitness. Collect at the desk or have it shipped anywhere in India via Shiprocket.",
  alternates: { canonical: "/shop" },
};

export const revalidate = 900;

/**
 * /shop — Shop board (09).
 *
 * The catalogue is read for the selected gym (cookie, or `?gym=` via the
 * proxy) and test fixtures are filtered out BEFORE anything renders. With
 * nothing left — today's live state, where the only product is a ZZ test
 * item — the page shows the "counter opens soon" state instead of an empty
 * grid; the search, filters and delivery cards hide with it.
 *
 * The route-level `loading.tsx` in this group shows the skeleton while the
 * (15-minute cached) catalogue read is in flight.
 */
export default async function ShopPage() {
  const cookieStore = await cookies();
  const location = await resolveLocation(cookieStore.get(LOCATION_STORAGE_KEY)?.value);

  const { data, degraded } = await getProducts(location);
  const products = publicProducts(data.products);
  const notSetUp = !location.mgd_location_id;
  const listed = products.length > 0 && !notSetUp;

  return (
    <>
      <PageHero
        eyebrow={`Shop · ${location.short_name}`}
        title="The counter, online"
        intro={
          listed ? (
            <>
              Supplements, apparel and training gear stocked at the gym. Stock
              shown for <b className="font-semibold text-ink">{location.name}</b>.
              Pick up at the desk or have it shipped.
            </>
          ) : (
            "Supplements, apparel and training gear stocked at the gym."
          )
        }
      />

      <Container className="pb-[72px]">
        {notSetUp ? (
          <ShopGymNotSetUpState location={location} />
        ) : listed ? (
          <ShopBrowser products={products} />
        ) : degraded ? (
          <ShopUnavailableState location={location} />
        ) : (
          <ShopEmptyState location={location} />
        )}
      </Container>

      {listed ? (
        <Container className="pb-[72px]">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4">
            <InfoCard title="Pickup at the gym">
              Order online, collect at the desk within 24 hours. No delivery
              charge.
            </InfoCard>
            <InfoCard title="Shipped via Shiprocket">
              {formatINR(SHIPPING_FLAT_RATE)} flat across India, 3–5 working
              days. Tracking link on WhatsApp.
            </InfoCard>
            <InfoCard title="Genuine stock only">
              Sourced from authorised distributors. Sealed tubs, scannable
              authenticity codes.
            </InfoCard>
          </div>
        </Container>
      ) : null}
    </>
  );
}

function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-[22px]">
      <Heading as="h2" size="card" className="!text-[20px]">
        {title}
      </Heading>
      <p className="m-0 mt-1.5 text-[15px] leading-[1.55] text-muted">{children}</p>
    </Card>
  );
}
