import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, Oswald } from "next/font/google";
import { cookies } from "next/headers";

import { AppProviders } from "@/components/providers/AppProviders";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { StickyActions } from "@/components/site/StickyActions";
import { TrialModal } from "@/components/site/TrialModal";
import {
  LOCATION_STORAGE_KEY,
  SITE_DESCRIPTION,
  SITE_NAME,
  siteUrl,
} from "@/lib/site";
import { getHeaderData } from "@/lib/header-data";
import { getLocations, resolveLocation } from "@/lib/site-settings";

import "../globals.css";

/**
 * Oswald 700 for display, Archivo for body/UI, IBM Plex Mono for image
 * placeholders — per the V2 token sheet. Self-hosted by next/font so there is
 * no render-blocking Google Fonts request and no layout shift.
 */
const oswald = Oswald({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

const archivo = Archivo({
  subsets: ["latin"],
  // 800 for the pin-code gym art (heavy outlined PIN + area name).
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  // 600 for the timetable times (the board sets them in Plex Mono 600).
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

/**
 * Site-wide metadata defaults.
 *
 * `generateMetadata` rather than a static object because the default title
 * names the gyms — and those come from `site_settings`. Adding a third
 * location updates the title without a code change.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locations = await getLocations();
  const names = locations.map((l) => l.short_name);
  const suffix =
    names.length > 1
      ? `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`
      : (names[0] ?? "");

  return {
    metadataBase: new URL(siteUrl()),
    title: {
      // Every route sets its own title; this is the suffix and the fallback.
      default: suffix ? `${SITE_NAME} — ${suffix}` : SITE_NAME,
      template: `%s — ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_IN",
      url: siteUrl(),
    },
    twitter: { card: "summary_large_image" },
    robots: { index: true, follow: true },
    alternates: { canonical: "/" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // The ink top bar is the first thing on every page.
  themeColor: "#101013",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Locations are fetched once, server-side, and handed to the client
  // providers. No client component ever fetches or hardcodes them.
  const [locations, cookieStore] = await Promise.all([
    getLocations(),
    cookies(),
  ]);

  const savedSlug = cookieStore.get(LOCATION_STORAGE_KEY)?.value;
  const initialSlug =
    (savedSlug && locations.some((l) => l.slug === savedSlug)
      ? savedSlug
      : locations.find((l) => l.is_default)?.slug) ??
    locations[0]?.slug ??
    "";

  // The footer's GSTIN is state-wise, so it follows the selected branch.
  const currentLocation = await resolveLocation(initialSlug);
  const header = await getHeaderData(currentLocation);

  return (
    <html
      lang="en-IN"
      className={`${oswald.variable} ${archivo.variable} ${plexMono.variable}`}
    >
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[300] focus:rounded-pill focus:bg-accent focus:px-5 focus:py-3 focus:text-[13px] focus:font-bold focus:uppercase focus:tracking-[.08em] focus:text-accent-ink"
        >
          Skip to content
        </a>

        <AppProviders locations={locations} initialLocationSlug={initialSlug}>
          <Header status={header.status} upNext={header.upNext} />
          <main id="main">{children}</main>
          <Footer locations={locations} currentLocation={currentLocation} />
          <StickyActions />
          <TrialModal />
          <CartDrawer />
        </AppProviders>
      </body>
    </html>
  );
}
