import { ContentBoard } from "@/components/admin/ContentBoard";
import { SiteStatsEditor } from "@/components/admin/SiteStatsEditor";
import { TestimonialsBoard } from "@/components/admin/TestimonialsBoard";
import { Heading } from "@/components/ui/Primitives";
import { canEditSettings, getAdminGate } from "@/lib/admin-auth";
import {
  readSiteStats,
  readTestimonials,
  readTrainerExtras,
} from "@/lib/admin-content";
import { getLocations } from "@/lib/site-settings";
import { getServerSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface TrainerRow {
  id: string;
  name: string;
  role: string | null;
  specialism: string | null;
  location_id: string | null;
  image_url: string | null;
  display_order: number;
  is_published: boolean;
}

/**
 * Content — imagery, coaches, testimonials and the member count.
 *
 * Reads the BASE trainers table rather than the public view, so an admin sees
 * unpublished rows too. RLS allows that only for `is_admin()`.
 *
 * The V2 data (coach extras, testimonials, member count) is read in queries of
 * its own, each fail-soft: before the V2 migration each comes back `pending`,
 * its editor shows the migration notice, and the original two queries above
 * are untouched — so photography and coaches work exactly as they did.
 */
export default async function AdminContentPage() {
  const gate = await getAdminGate();
  if (gate.status !== "ok") return null;

  const supabase = await getServerSupabase();

  const [{ data: trainerRows }, { data: imageRows }] = supabase
    ? await Promise.all([
        supabase
          .from("trainers")
          .select("*")
          .order("display_order", { ascending: true }),
        supabase.from("site_images").select("slot, url, alt"),
      ])
    : [{ data: null }, { data: null }];

  const [locations, trainerExtras, testimonials, siteStats] = await Promise.all([
    getLocations(),
    readTrainerExtras(supabase),
    readTestimonials(supabase),
    readSiteStats(supabase),
  ]);
  const gyms = locations.map((l) => ({ id: l.id, name: l.short_name }));
  const canEdit = canEditSettings(gate.admin);

  return (
    <>
      <div className="mb-6">
        <Heading as="h1" size="sub" className="mb-2">
          Content
        </Heading>
        <p className="m-0 max-w-[70ch] text-[14px] leading-[1.65] text-muted">
          Photography, coaches, testimonials and the member count on the public
          site. Nothing appears until you publish it or switch it on, so a
          half-filled row never goes live.
        </p>
        <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-2">
          {[
            ["#photography", "Photography"],
            ["#coaches", "Coaches"],
            ["#testimonials", "Testimonials"],
            ["#member-count", "Member count"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="inline-flex min-h-11 items-center rounded-pill border border-line px-4 text-[11px] font-bold uppercase tracking-[.08em] text-muted transition-colors hover:border-accent hover:text-text"
            >
              {label}
            </a>
          ))}
        </nav>
      </div>

      <div className="grid gap-10">
        <ContentBoard
          trainers={(trainerRows ?? []) as TrainerRow[]}
          trainerExtras={trainerExtras}
          images={(imageRows ?? []) as Array<{ slot: string; url: string | null; alt: string | null }>}
          locations={gyms}
          canEdit={canEdit}
        />

        <TestimonialsBoard
          load={testimonials}
          locations={gyms}
          canEdit={canEdit}
          currentYear={new Date().getFullYear()}
        />

        <SiteStatsEditor load={siteStats} canEdit={canEdit} />
      </div>
    </>
  );
}
