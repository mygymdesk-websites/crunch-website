import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { ProductDetail } from "@/components/shop/ProductDetail";
import { Breadcrumbs, Container, Heading } from "@/components/ui/Primitives";
import { getProducts } from "@/lib/content";
import {
  findProductBySlug,
  productTitle,
  publicProducts,
  sizeSiblings,
  slugify,
} from "@/lib/shop";
import { LOCATION_STORAGE_KEY } from "@/lib/site";
import { resolveLocation } from "@/lib/site-settings";

export const revalidate = 900;

/**
 * Resolve a product slug against the live, TEST-FILTERED catalogue for the
 * visitor's gym. A test fixture (ZZ brand / SKU, "smoke fixture") is not in
 * that list, so its URL is a real 404 — the same as any unknown slug.
 *
 * No `generateStaticParams`: the catalogue is live and location-scoped, and
 * the whole site renders per-request anyway (the location cookie is read in
 * the root layout). The catalogue read is cached for 15 minutes, so this
 * costs no extra MyGymDesk call.
 */
async function loadProduct(slug: string) {
  const cookieStore = await cookies();
  const location = await resolveLocation(cookieStore.get(LOCATION_STORAGE_KEY)?.value);
  const { data } = await getProducts(location);
  const products = publicProducts(data.products);
  return { product: findProductBySlug(products, slug), products };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await loadProduct(slug);
  if (!product) return { title: "Product not found" };

  const name = [product.name, product.size].filter(Boolean).join(" — ");

  return {
    title: name,
    description:
      product.description ??
      `${product.name} from ${product.brand ?? "Crunch Fitness"}, stocked at the gym.`,
    alternates: { canonical: `/shop/${slug}` },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { product, products } = await loadProduct(slug);
  if (!product) notFound();

  const crumbs = [
    { label: "Shop", href: "/shop" },
    ...(product.category?.name
      ? [
          {
            label: product.category.name,
            href: `/shop?category=${encodeURIComponent(slugify(product.category.name))}`,
          },
        ]
      : []),
    { label: productTitle(product) },
  ];

  return (
    <>
      <Container className="pt-7">
        <Breadcrumbs items={crumbs} />
      </Container>

      <Container className="pb-14 pt-6">
        <ProductDetail product={product} sizes={sizeSiblings(product, products)} />
      </Container>

      {/* Description from GymDesk only. The board's nutrition table has no data
          source, so it is not drawn rather than drawn with blanks. */}
      {product.description?.trim() ? (
        <Container as="section" className="pb-[72px]">
          <div className="max-w-[720px]">
            <Heading as="h2" size="sub" className="!text-[28px]">
              About this product
            </Heading>
            <p className="m-0 mt-3 whitespace-pre-line text-[16px] leading-[1.7] text-muted">
              {product.description.trim()}
            </p>
          </div>
        </Container>
      ) : null}
    </>
  );
}
