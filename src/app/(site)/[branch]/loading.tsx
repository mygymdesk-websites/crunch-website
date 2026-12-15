import { Container, SkeletonBlock } from "@/components/ui/Primitives";

/** Branch page fallback: the hero band, the overlapping info card, three cards. */
export default function BranchLoading() {
  return (
    <>
      <div className="bg-ink">
        <div className="mx-auto aspect-video max-h-[620px] max-w-[1440px]" />
      </div>
      <Container className="relative -mt-8 sm:-mt-[60px]">
        <div className="rounded-card border-2 border-ink bg-white p-5 sm:px-7 sm:py-6">
          <SkeletonBlock className="h-3 w-40 rounded-pill" />
          <SkeletonBlock className="mt-3 h-10 w-full max-w-md rounded-lg" />
          <SkeletonBlock className="mt-3 h-4 w-full max-w-xl rounded" />
        </div>
      </Container>
      <Container className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-6 py-14">
        <SkeletonBlock className="h-[200px] rounded-card" />
        <SkeletonBlock className="h-[200px] rounded-card" />
        <SkeletonBlock className="h-[200px] rounded-card" />
      </Container>
      <span className="sr-only" role="status">
        Loading…
      </span>
    </>
  );
}
