import type { CSSProperties } from "react";

import { branchName } from "@/components/places/place-format";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * The "Pin code" gym graphic from the client's design (Home board, "Pick your
 * home floor"; Overview › Image assets: "Branch card … 'Pin code' B · VK on
 * black, Gurgaon on white").
 *
 * Drawn in code rather than shipped as a picture: the PIN and the area name
 * come from `site_settings`, so the art is sharp at every size, needs no
 * upload, and a third gym gets its own card with no new file. Proportions are
 * transcribed from the board's artwork and scale with the card through
 * container units (1cqw = 1% of the card's width), inside the same 2:1 crop
 * the board uses.
 */
const RED = "#FF3D14";

export function PinCodeArt({
  location,
  tone,
}: {
  location: SiteLocation;
  /** The board alternates: first gym on ink, second on white. */
  tone: "ink" | "light";
}) {
  const ink = tone === "ink";
  const name = branchName(location);
  const pin = (location.postal_code ?? "").trim();

  const box: CSSProperties = {
    containerType: "inline-size",
    aspectRatio: "2 / 1",
    position: "relative",
    overflow: "hidden",
    background: ink ? "#111113" : "#ffffff",
    color: ink ? "#ffffff" : "#101013",
    fontFamily: "var(--font-body)",
  };
  const left = "10.7cqw";

  return (
    <div style={box} role="img" aria-label={`Crunch Fitness ${name}${pin ? `, ${pin}` : ""}`}>
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left,
          top: "6cqw",
          fontSize: "1.85cqw",
          fontWeight: 600,
          letterSpacing: ".26em",
          lineHeight: 1,
          color: RED,
          textTransform: "uppercase",
          whiteSpace: "nowrap",
        }}
      >
        Crunch Fitness
      </span>
      {pin ? (
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "12.8cqw",
            top: "14.3cqw",
            fontSize: "21cqw",
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: "-.035em",
            color: "transparent",
            WebkitTextStroke: `max(1.5px, .34cqw) ${RED}`,
            whiteSpace: "nowrap",
            fontVariantNumeric: "lining-nums",
          }}
        >
          {pin}
        </span>
      ) : null}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left,
          top: "36.3cqw",
          width: "7.4cqw",
          height: "max(3px, .6cqw)",
          background: RED,
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left,
          top: "38.2cqw",
          fontSize: "7cqw",
          fontWeight: 800,
          lineHeight: 1,
          letterSpacing: "-.01em",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
        }}
      >
        {name}
      </span>
    </div>
  );
}
