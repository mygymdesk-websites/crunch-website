"use client";

import { useTransition } from "react";

import { useLocation } from "@/components/providers/LocationProvider";
import { Button } from "@/components/ui/Button";

/**
 * "Make this my gym" on the Home gym picker. Sets the site-wide gym (cookie +
 * refresh), so classes, timetable, plans, shop stock, contact and footer all
 * follow it. The refresh runs inside a transition so the button can say it is
 * switching until the server has re-rendered for the new gym.
 */
export function MakeMyGymButton({ slug, name }: { slug: string; name: string }) {
  const { setLocationSlug } = useLocation();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      // md, not the board's sm: keeps the 44px touch target.
      size="md"
      disabled={pending}
      onClick={() => startTransition(() => setLocationSlug(slug))}
    >
      {pending ? (
        "Switching…"
      ) : (
        // The visible words stay in the accessible name; the gym is appended.
        <>
          Make this my gym<span className="sr-only">: {name}</span>
        </>
      )}
    </Button>
  );
}
