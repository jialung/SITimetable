/** One line in an agenda: color bar, time, module, room chip. */
import { h } from "../dom.js";
import { parseRoom } from "../rooms.js";
import { formatClock } from "../time.js";
import { describeClass } from "../timetable.js";

/**
 * @param {import("../timetable.js").TimetableEvent} event
 * @param {string} color
 * @param {"past" | "now" | ""} [status]
 */
export function eventRow(event, color, status = "") {
  const isExam = event.kind === "exam";
  const name = isExam ? `${event.code} exam` : `${event.code} ${describeClass(event)}`.trim();
  const details = isExam ? [event.title, event.seat && `seat ${event.seat}`] : [event.title];

  return h("div", { className: `ev ${status}`.trim(), style: { "--c": color } }, [
    h("span", { className: "ev-bar" }),
    h("div", { className: "ev-time", text: formatClock(event.startMinute) }, [
      h("span", { text: formatClock(event.endMinute) }),
    ]),
    h("div", { className: "ev-body" }, [
      h("b", { text: name }),
      h("span", { text: details.filter(Boolean).join(", ") }),
    ]),
    h("span", { className: "ev-room", text: parseRoom(event.location).code, attrs: { title: event.location || "" } }),
  ]);
}

/** @param {string} text */
export function emptyRow(text) {
  return h("p", { className: "empty", text });
}
