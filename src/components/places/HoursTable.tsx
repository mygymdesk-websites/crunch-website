import { cn } from "@/lib/cn";
import type { SiteLocation } from "@/lib/supabase/types";

/**
 * The opening-hours table (`.tbl` on the Branch and Contact boards): one row
 * per admin-entered day range, value right-aligned and bold, then the closure
 * note. A gym with no per-day rows yet falls back to its one-line summary
 * (Contact board, note 3).
 */
export function HoursTable({
  location,
  className,
}: {
  location: Pick<SiteLocation, "hours" | "hours_summary" | "closed_note">;
  className?: string;
}) {
  const rows = rowsOf(location);
  const note = location.closed_note?.trim();

  return (
    <div className={className}>
      {rows.length ? (
        <table className="w-full border-collapse text-[14px]">
          <caption className="sr-only">Opening hours</caption>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.label}-${row.value}`} className="border-b border-line">
                <th scope="row" className="px-3 py-3 text-left font-normal">
                  {row.label}
                </th>
                <td className="whitespace-nowrap px-3 py-3 text-right font-bold">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {note ? (
        <p className={cn("m-0 text-[13px] text-muted", rows.length ? "mt-2.5" : "")}>{note}</p>
      ) : null}
    </div>
  );
}

function rowsOf(location: Pick<SiteLocation, "hours" | "hours_summary">) {
  const rows = (Array.isArray(location.hours) ? location.hours : [])
    .map((row) => ({ label: (row.label ?? "").trim(), value: (row.value ?? "").trim() }))
    .filter((row) => row.label && row.value);
  if (rows.length) return rows;

  // "Mon–Sun · 05:30 – 23:00" → one row; anything else shows as typed.
  const summary = (location.hours_summary ?? "").trim();
  if (!summary) return [];
  const [label, ...rest] = summary.split(/\s*[·|]\s*/);
  const value = rest.join(" · ");
  return value ? [{ label, value }] : [{ label: "Hours", value: summary }];
}
