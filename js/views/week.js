/**
 * Week view: Monday to Friday (plus the weekend when it has classes) as an hour grid.
 * Tap a block to see its details under the grid.
 */
import { BREAKPOINTS, GRID_HOURS } from "../config.js";
import { byId, h, replaceChildren } from "../dom.js";
import { isOnline, parseRoom } from "../rooms.js";
import {
  addDays,
  dayOfMonth,
  daysBetween,
  formatClock,
  formatHour,
  formatLongDay,
  formatWeekRange,
  formatWeekday,
  mondayOf,
  toSingapore,
} from "../time.js";
import { eventRow } from "./event-row.js";

/** Hour row height in px. */
const ROW_HEIGHT = { phone: 52, tablet: 52, min: 44, max: 90 };
/** Shortest block in px, so a 30-minute class is still easy to tap. */
const MIN_BLOCK = 24;
/** Space to leave for the header above the grid and the key and button below, in side-by-side layout. */
const RESERVED_HEIGHT = 410;
const SHORT_TYPES = { Laboratory: "Lab" };

/**
 * @param {{
 *   onShiftWeek: (weeks: number) => void,
 *   onToday: () => void,
 *   onPick: (eventId: string | null) => void,
 * }} actions
 */
export function createWeekView({ onShiftWeek, onToday, onPick }) {
  const title = byId("week-title");
  const grid = byId("grid");
  const key = byId("key");
  const picked = byId("pick");
  const sideBySide = window.matchMedia(BREAKPOINTS.sideBySide);

  byId("week-prev").addEventListener("click", () => onShiftWeek(-1));
  byId("week-next").addEventListener("click", () => onShiftWeek(1));
  byId("week-today").addEventListener("click", onToday);
  grid.addEventListener("click", (e) => {
    const block = e.target.closest("button[data-event]");
    if (block) onPick(block.dataset.event);
  });

  /**
   * @param {import("../timetable.js").Timetable} timetable
   * @param {import("../state.js").State} state
   * @param {number} now ms
   */
  function render(timetable, state, now) {
    const monday = mondayOf(state.selectedDay);
    const hasWeekend = timetable.byDay.has(addDays(monday, 5)) || timetable.byDay.has(addDays(monday, 6));
    const days = Array.from({ length: hasWeekend ? 7 : 5 }, (_, i) => addDays(monday, i));
    const events = days.flatMap((day) => timetable.byDay.get(day) ?? []);
    const hours = hourRange(events);
    const rowHeight = pickRowHeight(hours);
    const nowSg = toSingapore(new Date(now));

    title.textContent = formatWeekRange(monday);
    grid.style.setProperty("--cols", String(days.length));
    grid.style.setProperty("--rh", `${rowHeight}px`);

    const columns = days.map((day) => {
      const column = h("div", { className: "col", style: { height: `${(hours.end - hours.start) * rowHeight}px` } });
      for (const event of timetable.byDay.get(day) ?? []) {
        column.append(block(event, timetable.colors.get(event.code), hours.start, rowHeight, state.pickedEventId));
      }
      return column;
    });

    const todayIndex = daysBetween(monday, nowSg.day);
    if (todayIndex >= 0 && todayIndex < days.length && nowSg.minutes >= hours.start * 60 && nowSg.minutes <= hours.end * 60) {
      columns[todayIndex].append(
        h("div", { className: "nowline", style: { top: `${((nowSg.minutes - hours.start * 60) / 60) * rowHeight}px` } }),
      );
    }

    replaceChildren(grid, [
      h("div"), // corner above the hour labels
      ...days.map((day) =>
        h("div", { className: dayHeadClass(day, nowSg.day, state.selectedDay), text: formatWeekday(day) }, [
          h("b", { text: String(dayOfMonth(day)) }),
        ]),
      ),
      hourLabels(hours, rowHeight),
      ...columns,
    ]);

    const codes = [...new Set(events.map((e) => e.code))];
    replaceChildren(
      key,
      codes.length
        ? codes.map((code) => h("span", { text: code, style: { "--c": timetable.colors.get(code) } }))
        : [h("span", { className: "hint", text: "No classes this week." })],
    );

    const pickedEvent = events.find((e) => e.id === state.pickedEventId);
    replaceChildren(picked, pickedEvent ? [eventRow(pickedEvent, timetable.colors.get(pickedEvent.code))] : []);
  }

  /** Phones and tablets use a fixed row height. Side by side, the grid fills the window height. */
  function pickRowHeight(hours) {
    if (!sideBySide.matches) return window.innerWidth >= 700 ? ROW_HEIGHT.tablet : ROW_HEIGHT.phone;
    const fit = Math.floor((window.innerHeight - RESERVED_HEIGHT) / (hours.end - hours.start));
    return Math.max(ROW_HEIGHT.min, Math.min(ROW_HEIGHT.max, fit));
  }

  return { render };
}

/** Widen the default hours to fit early or late classes. */
function hourRange(events) {
  let start = GRID_HOURS.start;
  let end = GRID_HOURS.end;
  for (const event of events) {
    start = Math.min(start, Math.floor(event.startMinute / 60));
    end = Math.max(end, Math.ceil(event.endMinute / 60));
  }
  return { start, end };
}

function hourLabels(hours, rowHeight) {
  const labels = [];
  for (let hour = hours.start; hour < hours.end; hour++) {
    labels.push(h("div", { text: formatHour(hour), style: { height: `${rowHeight}px` } }));
  }
  return h("div", { className: "hours" }, labels);
}

function dayHeadClass(day, todayDay, selectedDay) {
  return ["gh", day === todayDay && "today", day === selectedDay && "sel"].filter(Boolean).join(" ");
}

function block(event, color, startHour, rowHeight, pickedEventId) {
  const top = ((event.startMinute - startHour * 60) / 60) * rowHeight + 1;
  const height = Math.max(MIN_BLOCK, ((event.endMinute - event.startMinute) / 60) * rowHeight - 3);
  const type = event.kind === "exam" ? "Exam" : SHORT_TYPES[event.type] ?? event.type;
  const room = parseRoom(event.location).code;

  return h(
    "button",
    {
      className: `blk${isOnline(event.location) ? " online" : ""}`,
      style: { "--c": color, top: `${top}px`, height: `${height}px` },
      attrs: {
        "data-event": event.id,
        "aria-pressed": String(event.id === pickedEventId),
        "aria-label": `${event.course}, ${formatLongDay(event.day)} ${formatClock(event.startMinute)} to ${formatClock(event.endMinute)}, ${event.location}`,
      },
    },
    [h("b", { text: event.code }), type, h("span", { className: "blk-room", text: room })],
  );
}
