import type { Metadata } from "next";
import { cookies } from "next/headers";

import { CartView } from "@/components/shop/CartView";
import { Container, Heading } from "@/components/ui/Primitives";
import { getProducts } from "@/lib/content";
import { publicProducts } from "@/lib/shop";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { resolveLocation } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "Cart",
  description: "Your Crunch Fitness shop cart: pick up at the gym or have it delivered.",
  alternates: { canonical: "/cart" },
  // A cart is per-visitor and has no business in an index (same as /checkout).
  robots: { index: false, follow: true },
};

/**
 * /cart — the Cart board (11). The header cart icon links here.
 *
 * The cart itself lives in browser storage; the server supplies the live,
 * test-filtered catalogue for the selected gym so every line is re-checked
 * for price and stock. Switching gym refreshes this page, which re-validates
 * the same cart against the new gym's stock.
 */
export default async function CartPage() {
  const cookieStore = await cookies();
  const location = await resolveLocation(cookieStore.get(LOCATION_STORAGE_KEY)?.value);
  const { data, degraded } = await getProducts(location);

  return (
    <>
      <Container className="pb-4 pt-12">
        <Heading as="h1" size="page" className="!text-[clamp(44px,5.4vw,64px)]">
          Cart
        </Heading>
      </Container>
      <Container className="pb-[72px]">
        <CartView products={publicProducts(data.products)} degraded={degraded} />
      </Container>
    </>
  );
}
