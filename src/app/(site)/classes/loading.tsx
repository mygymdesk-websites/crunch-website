import { ClassCatalogSkeleton } from "@/components/classes/ClassCatalog";
import { Container, SkeletonBlock } from "@/components/ui/Primitives";

/**
 * Route-level fallback so a click on "Classes" paints immediately instead of
 * sitting on the previous page while the server renders.
 *
 * Scoped to this route rather than the whole site group on purpose. A
 * `loading.tsx` starts streaming the response, which commits the HTTP status
 * before the page body runs — so any route that can call `notFound()` would
 * start answering 200 instead of 404. `/classes` has no dynamic child and no
 * not-found path, so a boundary here is safe.
 */
export default function ClassesLoading() {
  return (
    <>
      <Container className="pb-8 pt-16">
        <SkeletonBlock className="h-3.5 w-44 rounded-pill" />
        <SkeletonBlock className="mt-4 h-[clamp(80px,12vw,150px)] w-full max-w-2xl rounded-lg" />
        <SkeletonBlock className="mt-4 h-4 w-full max-w-xl rounded" />
      </Container>
      <Container className="pb-12">
        <ClassCatalogSkeleton />
      </Container>
      <span className="sr-only" role="status">
        Loading classes…
      </span>
    </>
  );
}
