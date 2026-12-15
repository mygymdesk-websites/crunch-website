import { NextResponse, type NextRequest } from "next/server";

import { LOCATION_STORAGE_KEY } from "@/lib/site";

/**
 * `?gym=<slug>` selects the gym, exactly like the header pill does.
 *
 * The client's global rule: "The header pill sets the gym. Store it in a
 * cookie and in the URL (?gym=vasant-kunj)." A link from an ad or WhatsApp can
 * therefore open the site on the right branch.
 *
 * The cookie is written onto the INCOMING request as well as the response, so
 * the root layout (header, footer GSTIN) and the page render this very
 * request for the chosen gym — no mismatch, no second round trip. An unknown
 * slug is harmless: the layout validates it against `site_settings` and falls
 * back to the default gym.
 */
export function proxy(request: NextRequest) {
  const slug = request.nextUrl.searchParams.get("gym")?.trim().toLowerCase() ?? "";
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return NextResponse.next();

  request.cookies.set(LOCATION_STORAGE_KEY, slug);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set({
    name: LOCATION_STORAGE_KEY,
    value: slug,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon|apple-icon|admin).*)",
      has: [{ type: "query", key: "gym" }],
      // A prefetch is not a choice. Next prefetches visible links in the
      // background, so without this a page that merely SHOWED a
      // /free-trial?gym=gurgaon link switched the visitor to Gurgaon.
      //
      // Only full page loads, never RSC requests: router.refresh() after the
      // visitor picks another gym in the header re-requests the CURRENT URL,
      // and if that still carries ?gym=old the proxy would put the old gym
      // straight back. Client-side navigations to ?gym= links are handled by
      // GymParamSync in LocationProvider instead.
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
        { type: "header", key: "rsc" },
      ],
    },
  ],
};
