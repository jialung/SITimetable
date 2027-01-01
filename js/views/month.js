/**
 * Sidebar month (PC only): the picked day's month. The picked week is shaded,
 * days with classes get a dot, and tapping a day opens it.
 */
import { byId, h, replaceChildren } from "../dom.js";
import { addDays, dayOfMonth, formatLongDay, formatMonthYear, mondayOf, toSingapore } from "../time.js";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/** @param {{ onSelectDay: (day: string) => void }} actions */
export function createMonthView({ onSelectDay }) {
  const box = byId("mini");

  box.addEventListener("click", (e) => {
    const button = e.target.closest("button[data-day]");
    if (button) onSelectDay(button.dataset.day);
  });

  /**
   * @param {import("../timetable.js").Timetable} timetable
   * @param {import("../state.js").State} state
   * @param {number} now ms
   */
  function render(timetable, state, now) {
    box.hidden = !timetable.hasData;
    const todayDay = toSingapore(new Date(now)).day;
    const month = state.selectedDay.slice(0, 7); // "2027-01"
    const pickedWeek = mondayOf(state.selectedDay);

    const cells = LETTERS.map((letter) => h("span", { text: letter, attrs: { "aria-hidden": "true" } }));
    for (let monday = mondayOf(`${month}-01`); monday.slice(0, 7) <= month; monday = addDays(monday, 7)) {
      for (let i = 0; i < 7; i++) {
        const day = addDays(monday, i);
        if (day.slice(0, 7) !== month) {
          cells.push(h("span"));
          continue;
        }
        const className = [
          monday === pickedWeek && "wk",
          day === todayDay && "today",
          timetable.byDay.has(day) && "has",
        ].filter(Boolean).join(" ");
        cells.push(
          h("button", {
            className,
            text: String(dayOfMonth(day)),
            attrs: { "data-day": day, "aria-pressed": String(day === state.selectedDay), "aria-label": formatLongDay(day) },
          }),
        );
      }
    }

    replaceChildren(box, [
      h("h2", { text: formatMonthYear(state.selectedDay) }),
      h("div", { className: "mini-grid" }, cells),
    ]);
  }

  return { render };
}
