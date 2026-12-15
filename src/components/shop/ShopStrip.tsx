"use client";

import { useLocation } from "@/components/providers/LocationProvider";
import { ArrowLink, Container, Section, SectionHeader } from "@/components/ui/Primitives";
import type { MgdProduct } from "@/lib/mgd/types";
import { publicProducts, stockAtGym } from "@/lib/shop";
import { ProductCard } from "./ProductCard";

/**
 * "The counter, online / Fuel up" — the Home board's shop teaser (pin 9):
 * up to four products WITH STOCK at the selected gym, test items excluded,
 * cards in the `teaser` form ("Pick up today"). Renders nothing when there is
 * nothing to show — today's live state — so the band simply hides.
 *
 * Pass the raw catalogue for the selected gym; filtering happens here.
 */
export function ShopStrip({ products }: { products: MgdProduct[] }) {
  const { location } = useLocation();
  const shown = publicProducts(products)
    .filter((p) => stockAtGym(p, location) !== "out_of_stock")
    .slice(0, 4);
  if (shown.length === 0) return null;

  return (
    <Section band="white" aria-labelledby="shop-strip-title">
      <Container className="py-[72px]">
        <SectionHeader
          eyebrow="The counter, online"
          title="Fuel up"
          id="shop-strip-title"
          aside={<ArrowLink href="/shop">Shop all</ArrowLink>}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] sm:gap-5">
          {shown.map((product) => (
            <ProductCard key={product.id} product={product} teaser />
          ))}
        </div>
      </Container>
    </Section>
  );
}
