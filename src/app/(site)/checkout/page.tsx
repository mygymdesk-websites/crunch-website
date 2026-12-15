import type { Metadata } from "next";
import { cookies } from "next/headers";

import { CheckoutView } from "@/components/shop/CheckoutView";
import { Breadcrumbs, Container, Heading } from "@/components/ui/Primitives";
import { getProducts } from "@/lib/content";
import { publicProducts } from "@/lib/shop";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { resolveLocation } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Review your Crunch Fitness shop order and choose pickup or delivery.",
  alternates: { canonical: "/checkout" },
  // A cart is per-visitor and has no business in an index.
  robots: { index: false, follow: true },
};

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Live, test-filtered catalogue for the visitor's gym, so the cart's
  // snapshot prices and stock notes are reconciled against reality rather
  // than trusted.
  const cookieStore = await cookies();
  const location = await resolveLocation(cookieStore.get(LOCATION_STORAGE_KEY)?.value);
  const [{ data, degraded }, params] = await Promise.all([getProducts(location), searchParams]);

  return (
    <>
      <Container className="pt-7">
        <Breadcrumbs
          items={[
            { label: "Shop", href: "/shop" },
            { label: "Cart", href: "/cart" },
            { label: "Checkout" },
          ]}
        />
      </Container>
      <Container className="pb-8 pt-8">
        <Heading as="h1" size="page" className="!text-[clamp(44px,5.4vw,64px)]">
          Checkout
        </Heading>
      </Container>
      <Container className="pb-[72px]">
        <CheckoutView
          products={publicProducts(data.products)}
          degraded={degraded}
          initialFulfilment={params.fulfilment === "delivery" ? "courier" : "pickup"}
        />
      </Container>
    </>
  );
}
