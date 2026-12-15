"use client";

import type { ReactNode } from "react";

import type { SiteLocation } from "@/lib/supabase/types";
import { CartProvider } from "./CartProvider";
import { LocationProvider } from "./LocationProvider";
import { TrialModalProvider } from "./TrialModalProvider";

/**
 * One client boundary for the whole site.
 *
 * `locations` is passed down from a server component so no client code ever
 * fetches — or knows — the location list. That is what keeps the "locations
 * are data" rule true all the way to the leaf components.
 */
export function AppProviders({
  locations,
  initialLocationSlug,
  children,
}: {
  locations: SiteLocation[];
  initialLocationSlug: string;
  children: ReactNode;
}) {
  // No ThemeProvider: the V2 public site has one light palette. The admin
  // panel keeps its own theme switch in its own root layout.
  return (
    <LocationProvider locations={locations} initialSlug={initialLocationSlug}>
      <CartProvider>
        <TrialModalProvider>{children}</TrialModalProvider>
      </CartProvider>
    </LocationProvider>
  );
}
