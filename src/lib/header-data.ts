import "server-only";

import type { HeaderStatus, TickerItem } from "@/components/site/Header";

import { getClassSessions } from "./content";
import { openStatus, parseWeekHours } from "./hours";
import { firstName, occurrences, publicSessions, spots, whenLabel } from "./schedule";
import type { SiteLocation } from "./supabase/types";

/**
 * What the header needs for the selected gym, computed on the server in IST:
 * the open/closed line and the "Up next" ticker (client board: "uses the same
 * schedule … and appears on every page").
 *
 * The sessions read shares the 15-minute MyGymDesk cache with every other
 * timetable surface, so the ticker costs no extra API budget. A failed read
 * hides the ticker; it never breaks the page.
 */
export async function getHeaderData(
  location: SiteLocation | undefined,
  now: Date = new Date(),
): Promise<{ status: HeaderStatus | null; upNext: TickerItem[] }> {
  if (!location) return { status: null, upNext: [] };

  const s = openStatus(parseWeekHours(location), now);
  const status: HeaderStatus | null = s
    ? s.open
      ? { open: true, detail: `closes ${s.closesAt}` }
      : {
          open: false,
          detail:
            s.opensDay === "today"
              ? `opens ${s.opensAt}`
              : `opens ${s.opensAt} ${s.opensDay === "tomorrow" ? "tomorrow" : s.opensDay}`,
        }
    : null;

  const { data } = await getClassSessions(location);
  const upNext = occurrences(publicSessions(data), { days: 7, now })
    .slice(0, 3)
    .map((o, i): TickerItem => {
      const sp = spots(o.session);
      return {
        key: `${o.session.templateKey}-${o.date}-${i}`,
        name: o.session.name,
        coach: firstName(o.session.instructorName),
        when: whenLabel(o),
        // The board shows the spot count on the first (soonest) entry only.
        spots:
          i === 0
            ? sp.state === "full"
              ? "full"
              : `${sp.left} spot${sp.left === 1 ? "" : "s"}`
            : undefined,
      };
    });

  return { status, upNext };
}
