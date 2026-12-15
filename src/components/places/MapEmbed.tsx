import type { ReactNode } from "react";

import { ButtonAnchor } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { mapEmbedSrc } from "@/lib/location-format";
import type { SiteLocation } from "@/lib/supabase/types";

import { directionsUrl } from "./place-format";

/**
 * A gym's Google Maps embed, lazy-loaded. A blank (or non-Google) embed value
 * renders the striped placeholder with a Directions button instead (Branch
 * board, note 6). The caller sets the box size; `children` overlay it.
 */
export function MapEmbed({
  location,
  className,
  children,
}: {
  location: SiteLocation;
  className?: string;
  children?: ReactNode;
}) {
  const src = mapEmbedSrc(location.map_embed_url);

  return (
    <div className={cn("relative overflow-hidden bg-surface2", className)}>
      {src ? (
        <iframe
          src={src}
          title={`Map of ${location.name}`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      ) : (
        <div className="striped-placeholder absolute inset-0 grid place-content-center justify-items-center gap-3 p-5 text-center">
          <span className="font-mono text-[11px] font-medium uppercase tracking-[.1em] text-muted">
            Map coming soon
          </span>
          <ButtonAnchor
            href={directionsUrl(location)}
            target="_blank"
            rel="noopener noreferrer"
            variant="ink"
            size="md"
          >
            Get directions
          </ButtonAnchor>
        </div>
      )}
      {children}
    </div>
  );
}
