/**
 * Class strings shared by the three "places" pages, so their card rows and
 * eyebrow headings stay identical.
 */

/**
 * A card row that scrolls sideways with snap on phones (the next card peeks in)
 * and becomes a grid from `sm`. Add the grid columns at the call site.
 * The negative margin matches Container's 20 px phone padding, so the strip
 * runs edge to edge without widening the page.
 */
export const SNAP_ROW =
  "no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0";

/** One item in `SNAP_ROW`. */
export const SNAP_ITEM = "w-[78%] max-w-[320px] shrink-0 snap-start sm:w-auto sm:max-w-none";

/** An `h2`/`h3` that looks like the boards' eyebrow (`.eb`). */
export const EYEBROW_HEADING =
  "m-0 mb-2.5 font-body text-[12px] font-bold uppercase tracking-[.14em] text-accent-text";
