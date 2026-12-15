# Crunch website — V2 redesign for client handover

**Date:** 15 Dec 2026 · **Branch:** `redesign/v2-client-templates`
**Source:** the client's Claude Design file "Crunch Fitness website page templates"
(V2, 13 Dec 2026), saved verbatim in `design-export/v2/` (`*.dc.html` source,
`*.txt` text, `screens/` reference shots, `images/` the five embedded photos).
`Main.dc.html` is the client's own handoff board: sitemap, tokens, global rules,
fix list, open decisions and the MyGymDesk integration map.

## Intent

Crunch designed every public page themselves and handed it to us as the build
spec. The job is to make the live site match it — look, structure and the
behaviour rules written under each board — on top of the existing plumbing
(MyGymDesk Website API, Supabase, Razorpay/Shiprocket routes), so it can be
handed over.

## Decisions taken with the account owner (15 Dec)

| Topic | Decision |
|---|---|
| Member account | Restyle what exists (email-OTP sign-in + My Orders) in the new look, plus the "Get the CrunchX app" panel. The full dashboard (plan, freeze, PT left, dues, bookings, invoices, streak, badges) is a follow-up: the Website API has no member data and the SoW excluded self-service. |
| Sign-in | Keep email OTP. Checkout step 1 is "Your details" (name, mobile, email), not phone OTP. Phone OTP needs an SMS provider + DLT + a member-lookup endpoint. |
| Sections with no data source | Admin fields for what Crunch can type in — member count (with on/off), Google rating + review count per gym, testimonials (hidden until 3), gym amenities, coach "Ask me about" / PT level. Each section hides until filled. The busy-hours chart and "Quietest today" stay hidden until MyGymDesk exposes attendance by hour. |
| Delivery | Branch + PR + Vercel preview. No push to `main`. |

## Calls made by the builder (reversible)

1. **No dark mode on the public site.** The client's token sheet defines one
   light palette and the template header has no theme switch. Admin keeps its
   theme toggle (it has its own root layout).
2. **Routes follow the client's sitemap.** `/memberships` (301 from `/packages`),
   `/classes` and `/timetable` split as drawn, new `/personal-training`,
   `/free-trial`, and one branch template at `/{location-slug}`
   (`/vasant-kunj`, `/gurgaon`) — slugs come from `site_settings`, so a third
   gym gets a page with no code change. Inactive/unknown slug → 404.
3. **Plan names are derived, not echoed.** Membership cards are labelled from the
   plan interval (Monthly / Quarterly / Half-yearly / Yearly), which also hides
   the "Haly-Yearly" typo until Crunch fixes it in GymDesk.
4. **"Most popular"** uses MyGymDesk's own `featured` flag (no active-member count
   in the API). **"Best value"** = lowest per-month price, computed.
5. **Unconfirmed policy statements stay off the page.** Anything the client
   marked `[CONFIRM]` (both-gyms access, PT validity, returns window, referral
   bonus, transit note) is either hidden or rendered only from admin data. No
   bracketed placeholder text ever reaches the public site.
6. **Test data is hidden on the public site** — class/product names or brands
   prefixed `ZZ`, or descriptions containing "smoke fixture". The shop shows its
   empty state until real stock is loaded (the client asked for exactly this).
7. **Sweat level = MyGymDesk `intensity` (1–3); class blurb = description.**
   Both already exist in the API, so no new class-type fields are needed.
8. **PT packages read from MyGymDesk only.** There are none today (the "custom"
   interval rows are Weekly/Fortnight passes and a sauna pack, which the old
   page wrongly listed as PT). The PT page leads with the consult form and the
   coaches; the package grid appears when GymDesk has PT packages.
9. **Checkout keeps the existing API routes and modal logic**; it is restyled as
   the drawn 4-step panel (side panel on desktop, full screen on mobile).
10. **Prices show "incl. GST"** site-wide, as the templates do (the live Terms
    say inclusive; the 2022 manual says extra — listed for Crunch to confirm).

## Goals / non-goals / anti-goals

- **Goals:** every board in `design-export/v2` built at 1440 px and 390 px; the
  client's fix list closed where it is ours to close; data rules from each
  board's notes honoured; `npm run verify` green; handover notes updated.
- **Non-goals:** member dashboard, phone OTP, busy-hours data, Google Places
  sync, live Razorpay keys, a CMS for every static paragraph, PT terms policy
  text (no source copy).
- **Anti-goals:** fabricated numbers or quotes on a real business's site;
  hard-coded prices/classes/stock; a location name in code
  (`check:locations`); the MGD key in the browser (`check:mgd-key`).

## Build shape

1. **Foundation** — tokens in `globals.css` (white ground, ink, Crunch red,
   red-text, muted, line, panel, cream, orange, ok-green, category tints),
   Oswald 700, 1240 px container; primitives (Button with the 3 px ink drop
   shadow, Card 22 px, Chip, Eyebrow, SectionHeader, Sticker, StripeBand,
   GhostText, StatusPill, ArrowLink, SweatDots); Header (ink top bar with open
   status + phone/WhatsApp, nav, gym pill, account, cart, Join now, Up-next
   ticker on every page), Footer (stripe, "Come say hi." band, per-gym columns,
   GSTIN for the selected gym); pure helpers with tests (opening hours → open
   status and one-line hours, plan grouping, class/session helpers, test-item
   filter, stock badge).
2. **Admin + data** — one additive migration (amenities, Google rating/count,
   trainer ask-me-about + PT level, testimonials table, site stats), fail-soft
   readers so the site works before the migration is applied, admin editors.
3. **Pages** — Home, Branch, Classes, Timetable, Memberships (with the plan
   quiz), Personal training, Free trial (+ restyled pop-up), Shop, Product,
   Cart + shop checkout, About, Contact, Account, Policies, States (404, error,
   loading, empty, API down, gym not set up), mobile nav.
4. **Verify** — typecheck, lint, tests, guard scripts, production build,
   screenshots at 1440/390 against `design-export/v2/screens`, 0 horizontal
   overflow, code review, HANDOFF update, PR with preview.
