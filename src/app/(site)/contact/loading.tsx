import { Container, SkeletonBlock } from "@/components/ui/Primitives";

/** Route-level fallback, shaped like the page: intro, then form + rail. */
export default function ContactLoading() {
  return (
    <Container className="py-16">
      <SkeletonBlock className="h-4 w-24" />
      <SkeletonBlock className="mt-5 h-12 w-full max-w-2xl" />
      <SkeletonBlock className="mt-4 h-4 w-full max-w-xl" />
      <div className="mt-12 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <SkeletonBlock className="h-[520px]" />
        <SkeletonBlock className="h-[520px]" />
      </div>
      <span className="sr-only" role="status">
        Loading…
      </span>
    </Container>
  );
}
