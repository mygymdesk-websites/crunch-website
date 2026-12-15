import { TimetableSkeleton } from "@/components/classes/Timetable";
import { Container, SkeletonBlock } from "@/components/ui/Primitives";

/**
 * Route-level fallback for /timetable. Safe here for the same reason as on
 * /classes: no dynamic child and no `notFound()` path, so streaming early
 * cannot turn a 404 into a 200.
 */
export default function TimetableLoading() {
  return (
    <>
      <Container className="pb-8 pt-16">
        <SkeletonBlock className="h-3.5 w-40 rounded-pill" />
        <SkeletonBlock className="mt-4 h-[clamp(44px,6.4vw,76px)] w-full max-w-xl rounded-lg" />
        <SkeletonBlock className="mt-4 h-4 w-full max-w-md rounded" />
      </Container>
      <Container className="pb-12">
        <TimetableSkeleton />
      </Container>
      <span className="sr-only" role="status">
        Loading the timetable…
      </span>
    </>
  );
}
