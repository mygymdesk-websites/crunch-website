import { ShopSkeleton } from "@/components/shop/ShopBrowser";
import { Container, SkeletonBlock } from "@/components/ui/Primitives";

/**
 * Route-level fallback for the shop listing — skeletons in the final layout
 * (States board: "no spinners over 300 ms").
 *
 * It lives inside the `(browse)` route group so the boundary applies to `/shop`
 * ONLY. A loading boundary starts streaming, which commits the HTTP status
 * before the page body runs — and `shop/[slug]` calls `notFound()`, so a
 * boundary above it would turn every missing product into a soft 200. The
 * group scopes the boundary without changing the URL.
 */
export default function ShopLoading() {
  return (
    <>
      <Container className="pb-8 pt-10">
        <SkeletonBlock className="h-3 w-28 rounded-pill" />
        <SkeletonBlock className="mt-4 h-14 w-full max-w-[560px]" />
        <SkeletonBlock className="mt-4 h-4 w-full max-w-[640px]" />
      </Container>
      <Container className="pb-[72px]">
        <SkeletonBlock className="mb-6 h-[46px] w-full max-w-[520px]" />
        <ShopSkeleton />
      </Container>
      <span className="sr-only" role="status">
        Loading products…
      </span>
    </>
  );
}
