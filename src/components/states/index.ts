/**
 * Shared page states (board 16, "States"): empty, API down, gym not set up,
 * success. Server-safe — none of these use hooks, so pass the location in
 * (server: `resolveLocation(...)`; client: `useLocation().location`).
 *
 * The 404 lives in `app/(site)/not-found.tsx` and the error boundary in
 * `app/(site)/error.tsx`.
 */
export { ApiDownCard, STALE_LIMIT_MINUTES } from "@/components/states/ApiDownCard";
export { EmptyState } from "@/components/states/EmptyState";
export { GymContactActions } from "@/components/states/GymContactActions";
export { GymNotSetUpCard, isGymSetUp } from "@/components/states/GymNotSetUpCard";
export { StateCard, TickMark } from "@/components/states/StateCard";
export { SuccessState } from "@/components/states/SuccessState";
