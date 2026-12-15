import { Container, SkeletonBlock } from "@/components/ui/Primitives";

/** Route-level fallback for /personal-training while plans and coaches load. */
export default function PersonalTrainingLoading() {
  return (
    <>
      <Container className="pb-8 pt-10">
        <SkeletonBlock className="h-3 w-48 rounded" />
        <SkeletonBlock className="mt-4 h-14 w-full max-w-[860px] rounded-lg" />
        <SkeletonBlock className="mt-5 h-4 w-full max-w-[640px] rounded" />
      </Container>
      <Container className="grid gap-8 pt-14 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <SkeletonBlock className="h-10 w-14 rounded-md" />
            <SkeletonBlock className="mt-3 h-4 w-2/3 rounded" />
            <SkeletonBlock className="mt-2 h-3 w-full rounded" />
          </div>
        ))}
      </Container>
      <span className="sr-only" role="status">
        Loading personal training…
      </span>
    </>
  );
}
