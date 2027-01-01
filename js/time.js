/**
 * Date and time helpers. Everything is in Singapore time.
 *
 * A "day" is a string "YYYY-MM-DD" (a Singapore calendar date). Strings sort and
 * compare correctly, and do not shift when the device is in another time zone.
 * For date math, a day is turned into a Date at UTC midnight, never local midnight.
 */
import { TIME_ZONE } from "./config.js";

const DAY_MS = 86_400_000;

const partsFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/**
 * @param {Date} date
 * @returns {{ day: string, minutes: number }} Singapore date and minutes since midnight.
 */
export function toSingapore(date) {
  const parts = Object.fromEntries(partsFormat.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** @returns {string} Today's Singapore day. */
export function today() {
  return toSingapore(new Date()).day;
}

/** @param {string} day @returns {Date} UTC midnight of that day. */
export function dayToDate(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** @param {Date} date UTC midnight. @returns {string} */
export function dateToDay(date) {
  return date.toISOString().slice(0, 10);
}

/** @param {string} day @param {number} n @returns {string} */
export function addDays(day, n) {
  return dateToDay(new Date(dayToDate(day).getTime() + n * DAY_MS));
}

/** @param {string} day @returns {string} The Monday of that week. */
export function mondayOf(day) {
  const weekday = (dayToDate(day).getUTCDay() + 6) % 7; // Monday = 0
  return addDays(day, -weekday);
}

/** @param {string} from @param {string} to @returns {number} Whole days from `from` to `to`. */
export function daysBetween(from, to) {
  return Math.round((dayToDate(to) - dayToDate(from)) / DAY_MS);
}

/** @param {number} minutes Minutes since midnight. @returns {string} "09:05" */
export function formatClock(minutes) {
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/** @param {number} minutes @returns {string} "40 min" or "2 h 5 min" */
export function formatDuration(minutes) {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
}

/** @param {number} hour 0-23 @returns {string} "9 AM", "12 PM", "5 PM" */
export function formatHour(hour) {
  const suffix = hour < 12 ? "AM" : "PM";
  const twelveHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${twelveHour} ${suffix}`;
}

// Day formatters read a UTC-midnight Date, so they use the UTC zone.
const weekdayFormat = new Intl.DateTimeFormat("en-SG", { timeZone: "UTC", weekday: "short" });
const monthFormat = new Intl.DateTimeFormat("en-SG", { timeZone: "UTC", month: "short" });
const longDayFormat = new Intl.DateTimeFormat("en-SG", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const dayMonthFormat = new Intl.DateTimeFormat("en-SG", { timeZone: "UTC", day: "numeric", month: "long" });
const dayMonthYearFormat = new Intl.DateTimeFormat("en-SG", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });
const longWeekdayFormat = new Intl.DateTimeFormat("en-SG", { timeZone: "UTC", weekday: "long" });
const monthYearFormat = new Intl.DateTimeFormat("en-SG", { timeZone: "UTC", month: "long", year: "numeric" });
const stampFormat = new Intl.DateTimeFormat("en-SG", { timeZone: TIME_ZONE, dateStyle: "medium", timeStyle: "short" });

/** @param {string} day @returns {string} "Wed" */
export const formatWeekday = (day) => weekdayFormat.format(dayToDate(day));

/** @param {string} day @returns {number} 6 */
export const dayOfMonth = (day) => dayToDate(day).getUTCDate();

/** @param {string} day @returns {string} "Wednesday, 6 January" */
export const formatLongDay = (day) => longDayFormat.format(dayToDate(day));

/** @param {string} day @returns {string} "Wednesday" */
export const formatLongWeekday = (day) => longWeekdayFormat.format(dayToDate(day));

/** @param {string} day @returns {string} "6 January" */
export const formatDayMonth = (day) => dayMonthFormat.format(dayToDate(day));

/** @param {string} day @returns {string} "January 2027" */
export const formatMonthYear = (day) => monthYearFormat.format(dayToDate(day));

/** @param {string} day @returns {string} "Wed 6 Jan" */
export function formatShortDay(day) {
  const date = dayToDate(day);
  return `${weekdayFormat.format(date)} ${date.getUTCDate()} ${monthFormat.format(date)}`;
}

/** @param {string} iso @returns {string} "1 Jan 2027, 9:17 pm" */
export const formatStamp = (iso) => stampFormat.format(new Date(iso));

/**
 * @param {string} monday
 * @returns {string} "4 to 8 January 2027", or "29 December to 2 January 2027"
 */
export function formatWeekRange(monday) {
  const start = dayToDate(monday);
  const end = dayToDate(addDays(monday, 4));
  const startText = start.getUTCMonth() === end.getUTCMonth() ? String(start.getUTCDate()) : dayMonthFormat.format(start);
  return `${startText} to ${dayMonthYearFormat.format(end)}`;
}
