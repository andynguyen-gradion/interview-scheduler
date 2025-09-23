function formatDate(dt: Date): string {
  const pad = (n: number) => `${n}`.padStart(2, "0");
  return (
    dt.getUTCFullYear().toString() +
    pad(dt.getUTCMonth() + 1) +
    pad(dt.getUTCDate()) +
    "T" +
    pad(dt.getUTCHours()) +
    pad(dt.getUTCMinutes()) +
    pad(dt.getUTCSeconds()) +
    "Z"
  );
}

export function buildICS(options: {
  uid: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  organizerEmail: string;
  attendeeEmails: string[];
  location?: string;
  url?: string;
}): string {
  const lines: string[] = [];
  lines.push("BEGIN:VCALENDAR");
  lines.push("PRODID:-//Interview Scheduler//EN");
  lines.push("VERSION:2.0");
  lines.push("CALSCALE:GREGORIAN");
  lines.push("METHOD:REQUEST");
  lines.push("BEGIN:VEVENT");
  lines.push(`UID:${options.uid}`);
  lines.push(`DTSTAMP:${formatDate(new Date())}`);
  lines.push(`DTSTART:${formatDate(options.start)}`);
  lines.push(`DTEND:${formatDate(options.end)}`);
  lines.push(`SUMMARY:${escapeText(options.title)}`);
  if (options.description) lines.push(`DESCRIPTION:${escapeText(options.description)}`);
  if (options.location) lines.push(`LOCATION:${escapeText(options.location)}`);
  if (options.url) lines.push(`URL:${options.url}`);
  lines.push(`ORGANIZER;CN=Organizer:mailto:${options.organizerEmail}`);
  for (const a of options.attendeeEmails) {
    lines.push(`ATTENDEE;RSVP=TRUE:mailto:${a}`);
  }
  lines.push("END:VEVENT");
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}


