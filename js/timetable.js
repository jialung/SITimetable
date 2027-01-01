/**
 * Turns saved data into the timetable the views draw: events with readable
 * names, grouped by day, with one color per module.
 */
import { MODULE_COLORS } from "./config.js";
import { toSingapore } from "./time.js";

/**
 * @typedef {object} TimetableEvent
 * @property {string} id         Stable across re-imports of the same class.
 * @property {"class" | "exam"} kind
 * @property {string} course     "ABC 1001 - Example Module"
 * @property {string} code       "ABC 1001"
 * @property {string} title      "Example Module"
 * @property {string} start      ISO UTC
 * @property {string} end        ISO UTC
 * @property {string} day        Singapore day of the start
 * @property {number} startMinute Minutes since Singapore midnight
 * @property {number} endMinute   Same; 1440 if it ends on a later day
 * @property {string} location
 * @property {string} section    "P3", "ALL" (classes)
 * @property {string} type       "Laboratory" (classes)
 * @property {string} instructors (classes)
 * @property {string} seat       (exams)
 */

/**
 * @typedef {object} Timetable
 * @property {TimetableEvent[]} classes  Sorted by start.
 * @property {TimetableEvent[]} exams    Sorted by start.
 * @property {Map<string, TimetableEvent[]>} byDay  Classes and exams, sorted.
 * @property {Map<string, string>} colors  Module code to color.
 * @property {{ classes?: string, exams?: string }} updated  When each list was fetched.
 * @property {boolean} hasData  True once either list was fetched, even if empty.
 */

/**
 * @param {import("./storage.js").Saved} saved
 * @returns {Timetable}
 */
export function buildTimetable(saved) {
  const classes = (saved.classes?.items ?? []).map((item) => toEvent(item, "class")).sort(byStart);
  const exams = (saved.exams?.items ?? []).map((item) => toEvent(item, "exam")).sort(byStart);

  const byDay = new Map();
  for (const event of [...classes, ...exams].sort(byStart)) {
    if (!byDay.has(event.day)) byDay.set(event.day, []);
    byDay.get(event.day).push(event);
  }

  const codes = [...new Set([...classes, ...exams].map((e) => e.code))].sort();
  const colors = new Map(codes.map((code, i) => [code, MODULE_COLORS[i % MODULE_COLORS.length]]));

  return {
    classes,
    exams,
    byDay,
    colors,
    updated: { classes: saved.classes?.at, exams: saved.exams?.at },
    hasData: Boolean(saved.classes || saved.exams),
  };
}

/**
 * The class or exam happening now, else the next one.
 * @param {Timetable} timetable
 * @param {number} now ms
 * @returns {{ event: TimetableEvent, isNow: boolean } | null}
 */
export function currentOrNext(timetable, now) {
  const all = [...timetable.classes, ...timetable.exams].sort(byStart);
  const current = all.find((e) => Date.parse(e.start) <= now && Date.parse(e.end) > now);
  if (current) return { event: current, isNow: true };
  const next = all.find((e) => Date.parse(e.start) > now);
  return next ? { event: next, isNow: false } : null;
}

/** @param {TimetableEvent} event @returns {string} "Laboratory P3", or "Lecture" when the section is ALL */
export function describeClass(event) {
  return [event.type, event.section !== "ALL" ? event.section : ""].filter(Boolean).join(" ");
}

/** @param {import("./transfer.js").StoredItem} item @param {"class"|"exam"} kind @returns {TimetableEvent} */
function toEvent(item, kind) {
  const start = toSingapore(new Date(item.a));
  const end = toSingapore(new Date(item.b));
  const [code, ...rest] = item.c.split(" - ");
  return {
    id: [kind, item.c, item.a, item.b, item.s, item.t].join("|"),
    kind,
    course: item.c,
    code,
    title: rest.join(" - ") || item.c,
    start: item.a,
    end: item.b,
    day: start.day,
    startMinute: start.minutes,
    endMinute: end.day === start.day ? end.minutes : 24 * 60,
    location: item.l,
    section: item.s,
    type: item.t,
    instructors: item.p,
    seat: item.n,
  };
}

function byStart(a, b) {
  return a.start.localeCompare(b.start);
}
