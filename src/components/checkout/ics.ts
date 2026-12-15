/**
 * "Add to calendar" for a confirmed class booking (Checkout board §4: ".ics
 * download for classes"). Generated in the browser from what the confirmed
 * screen already holds — no server call, no stored file.
 *
 * Times are IST (the timetable carries no timezone; the whole site assumes
 * Asia/Kolkata) and are written as UTC, so no VTIMEZONE block is needed.
 */

function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function utcStamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** RFC 5545 line folding: 75 octets max, continuation lines start with a space. */
function fold(line: string): string {
  const out: string[] = [];
  let rest = line;
  while (rest.length > 73) {
    out.push(rest.slice(0, 73));
    rest = ` ${rest.slice(73)}`;
  }
  out.push(rest);
  return out.join("\r\n");
}

export function classBookingIcs({
  uid,
  title,
  date,
  startTime,
  durationMin,
  location,
  description,
  now = new Date(),
}: {
  uid: string;
  title: string;
  /** ISO date (YYYY-MM-DD) of the booked occurrence, IST. */
  date: string;
  /** "HH:MM", IST. */
  startTime: string;
  durationMin: number;
  location?: string;
  description?: string;
  now?: Date;
}): string | null {
  const start = new Date(`${date}T${startTime.slice(0, 5)}:00+05:30`);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start.getTime() + Math.max(15, durationMin || 60) * 60_000);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Crunch Fitness//Website booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeText(uid)}`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${utcStamp(start)}`,
    `DTEND:${utcStamp(end)}`,
    `SUMMARY:${escapeText(title)}`,
    location ? `LOCATION:${escapeText(location)}` : null,
    description ? `DESCRIPTION:${escapeText(description)}` : null,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter((l): l is string => Boolean(l));

  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** Hand a generated .ics to the browser as a download. */
export function downloadIcs(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
