import { Container, SkeletonBlock } from "@/components/ui/Primitives";

/**
 * Route-level fallback for /memberships while the plans load. See the note
 * in `classes/loading.tsx`: a loading boundary commits the HTTP status early,
 * so it belongs only on routes with no `notFound()` path beneath them.
 */
export default function MembershipsLoading() {
  return (
    <>
      <Container className="pb-8 pt-6">
        <SkeletonBlock className="h-3.5 w-36 rounded" />
        <SkeletonBlock className="mt-10 h-3 w-44 rounded" />
        <SkeletonBlock className="mt-4 h-14 w-full max-w-[560px] rounded-lg" />
        <SkeletonBlock className="mt-3 h-14 w-full max-w-[480px] rounded-lg" />
        <SkeletonBlock className="mt-5 h-4 w-full max-w-[680px] rounded" />
      </Container>

      <div className="bg-cream">
        <Container className="grid gap-10 py-16 lg:grid-cols-2">
          <div>
            <SkeletonBlock className="h-3 w-32 rounded" />
            <SkeletonBlock className="mt-4 h-12 w-4/5 rounded-lg" />
            <SkeletonBlock className="mt-8 h-11 w-full max-w-[420px] rounded-pill" />
            <SkeletonBlock className="mt-5 h-11 w-full max-w-[420px] rounded-pill" />
            <SkeletonBlock className="mt-5 h-11 w-full max-w-[420px] rounded-pill" />
          </div>
          <SkeletonBlock className="h-[320px] rounded-card" />
        </Container>
      </div>

      <Container className="grid gap-5 pt-14 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-card border border-card-line p-[26px]">
            <SkeletonBlock className="h-3 w-1/2 rounded" />
            <SkeletonBlock className="mt-4 h-12 w-3/4 rounded-md" />
            <SkeletonBlock className="mt-3 h-3 w-full rounded" />
            <SkeletonBlock className="mt-6 h-[46px] rounded-pill" />
          </div>
        ))}
      </Container>

      <span className="sr-only" role="status">
        Loading membership plans…
      </span>
    </>
  );
}
