/**
 * What the user is looking at. Views read it; only main.js changes it.
 *
 * @typedef {object} State
 * @property {"today" | "week" | "exams" | "setup"} view
 * @property {string} selectedDay   Singapore day shown in Today. The week grid shows its week.
 * @property {string | null} pickedEventId  Week grid block the user tapped.
 */

import { today } from "./time.js";

/**
 * Start on today, or on the first class day when today is outside the term.
 * @param {import("./timetable.js").Timetable} timetable
 * @returns {string}
 */
export function startDay(timetable) {
  const now = today();
  const days = [...timetable.byDay.keys()].sort();
  if (!days.length) return now;
  const outsideTerm = now < days[0] || now > days[days.length - 1];
  return outsideTerm ? days[0] : now;
}

/** @param {import("./timetable.js").Timetable} timetable @returns {State} */
export function createState(timetable) {
  return {
    view: timetable.hasData ? "today" : "setup",
    selectedDay: startDay(timetable),
    pickedEventId: null,
  };
}
