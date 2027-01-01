/**
 * Builds .ics calendar files (RFC 5545). Times are written in UTC ("Z"),
 * so every calendar app places them right without a time zone block.
 */
import { TIME_ZONE } from "./config.js";

/**
 * @param {import("./timetable.js").TimetableEvent[]} events
 * @param {{ name: string, now?: Date }} options
 * @returns {string} Whole file, CRLF line endings.
 */
export function buildCalendar(events, { name, now = new Date() }) {
  const stamp = icsTime(now.toISOString());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SITimetable//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(name)}`,
    `X-WR-TIMEZONE:${TIME_ZONE}`,
  ];
  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid(uidSource(event))}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsTime(event.start)}`,
      `DTEND:${icsTime(event.end)}`,
      `SUMMARY:${escapeText(summary(event))}`,
    );
    if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);
    const description = describe(event);
    if (description) lines.push(`DESCRIPTION:${escapeText(description)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Do not change: files people already imported use UIDs made from exactly this string. */
function uidSource(event) {
  return [event.course, event.start, event.end, event.section || "", event.type || ""].join("|");
}

function summary(event) {
  if (event.kind === "exam") return `${event.course} (Exam)`;
  return [event.course, event.section, event.type].filter(Boolean).join(" - ");
}

function describe(event) {
  if (event.kind === "exam") return event.seat ? `Seat Number: ${event.seat}` : "";
  return event.instructors ? `Profs\n${event.instructors}` : "";
}

/** "2027-01-07T03:00:00.000Z" -> "20270107T030000Z" */
export function icsTime(iso) {
  return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
}

/** Escape per RFC 5545 section 3.3.11. */
export function escapeText(value) {
  return String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Lines longer than 75 octets continue on the next line after a space (RFC 5545 section 3.1). */
export function fold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const chSize = new TextEncoder().encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines start with a space
    if (size + chSize > limit) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += ch;
    size += chSize;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

/**
 * Same class, same UID, so re-importing updates events instead of copying them
 * (Apple Calendar and Outlook; Google Calendar may still copy).
 * Two 32-bit FNV-1a style hashes: short, stable and collision-safe enough here.
 */
export function uid(id) {
  let a = 0x811c9dc5;
  let b = 0x01234567;
  for (let i = 0; i < id.length; i++) {
    a = Math.imul(a ^ id.charCodeAt(i), 16777619) >>> 0;
    b = Math.imul(b ^ id.charCodeAt(i), 2246822519) >>> 0;
  }
  return `${a.toString(16)}${b.toString(16)}@sitimetable`;
}
