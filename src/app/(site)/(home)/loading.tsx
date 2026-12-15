import { Container, SkeletonBlock, StripeBand } from "@/components/ui/Primitives";
import { cn } from "@/lib/cn";

/**
 * A shimmer block in a given shape. The shape (size + radius) sits on a
 * clipping wrapper so it never fights SkeletonBlock's own radius class.
 */
function Bone({ className }: { className: string }) {
  return (
    <div className={cn("overflow-hidden", className)}>
      <SkeletonBlock className="h-full w-full" />
    </div>
  );
}

/**
 * Route-level fallback for the homepage, shaped like the V2 Home board: the
 * split hero with its arch-cropped photo, the stripe, the cream "What brings
 * you in?" band and the gym cards.
 *
 * Inside the `(home)` route group so it covers `/` only. Placed at the site
 * root it would also sit above the `[...notFound]` catch-all, and a streaming
 * boundary commits the HTTP status before `notFound()` runs — every unknown URL
 * would answer 200 instead of 404.
 */
export default function HomeLoading() {
  return (
    <>
      <section className="bg-white">
        <Container className="grid items-center gap-8 pb-12 pt-7 sm:gap-12 sm:pb-20 sm:pt-14 lg:grid-cols-2">
          <div>
            <Bone className="h-3 w-64 max-w-full rounded-pill" />
            <Bone className="mt-4 h-[clamp(48px,8vw,92px)] w-[85%] rounded-[10px]" />
            <Bone className="mt-3 h-[clamp(48px,8vw,92px)] w-[95%] rounded-[10px]" />
            <Bone className="mt-3 h-[clamp(48px,8vw,92px)] w-[70%] rounded-[10px]" />
            <Bone className="mt-6 h-5 w-full max-w-[500px] rounded-[10px]" />
            <Bone className="mt-2 h-5 w-[80%] max-w-[420px] rounded-[10px]" />
            <div className="mt-7 hidden gap-3 sm:flex">
              <Bone className="h-[46px] w-40 rounded-pill" />
              <Bone className="h-[46px] w-56 rounded-pill" />
            </div>
          </div>
          <Bone className="aspect-[4/3] w-full rounded-[140px_140px_14px_14px] sm:rounded-[240px_240px_24px_24px]" />
        </Container>
      </section>
      <StripeBand />
      <section className="bg-cream">
        <Container className="py-12 sm:py-16">
          <Bone className="h-3 w-24 rounded-pill" />
          <Bone className="mt-3 h-10 w-full max-w-md rounded-[10px]" />
          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Bone key={i} className="h-40 rounded-card" />
            ))}
          </div>
        </Container>
      </section>
      <Container className="pt-12 sm:pt-[72px]">
        <Bone className="h-3 w-24 rounded-pill" />
        <Bone className="mt-3 h-10 w-full max-w-md rounded-[10px]" />
        <div className="mt-7 grid gap-6 md:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <Bone key={i} className="aspect-[2/1] w-full rounded-card" />
          ))}
        </div>
      </Container>
      <span className="sr-only" role="status">
        Loading…
      </span>
    </>
  );
}
