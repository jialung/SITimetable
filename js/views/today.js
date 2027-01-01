/**
 * Today view: today's date, a card for the class happening now (or next),
 * a day strip for the week, and the picked day's classes.
 */
import { byId, h, replaceChildren } from "../dom.js";
import { parseRoom } from "../rooms.js";
import {
  addDays,
  dayOfMonth,
  formatClock,
  formatDayMonth,
  formatDuration,
  formatLongDay,
  formatLongWeekday,
  formatShortDay,
  formatWeekday,
  mondayOf,
  toSingapore,
} from "../time.js";
import { currentOrNext, describeClass } from "../timetable.js";
import { emptyRow, eventRow } from "./event-row.js";

const SVG = "http://www.w3.org/2000/svg";

/** @param {{ onSelectDay: (day: string) => void }} actions */
export function createTodayView({ onSelectDay }) {
  const titleWeekday = byId("title-weekday");
  const titleDate = byId("title-date");
  const signHead = byId("sign-head");
  const sign = byId("sign");
  const days = byId("days");
  const dayHeading = byId("day-head");
  const dayList = byId("day-list");

  days.addEventListener("click", (e) => {
    const button = e.target.closest("button[data-day]");
    if (button) onSelectDay(button.dataset.day);
  });

  /**
   * @param {import("../timetable.js").Timetable} timetable
   * @param {import("../state.js").State} state
   * @param {number} now ms
   */
  function render(timetable, state, now) {
    const todayDay = toSingapore(new Date(now)).day;
    titleWeekday.textContent = formatLongWeekday(todayDay);
    titleDate.textContent = formatDayMonth(todayDay);
    renderSign(timetable, now);
    renderDays(timetable, state.selectedDay, todayDay);
    renderDayList(timetable, state.selectedDay, now);
  }

  function renderSign(timetable, now) {
    const found = currentOrNext(timetable, now);

    if (!found) {
      const hadClasses = timetable.classes.length > 0;
      signHead.textContent = "Up next";
      sign.style.removeProperty("--c");
      replaceChildren(sign, [
        h("span", { className: "badge", text: hadClasses ? "That's all" : "No classes yet" }),
        h("p", { className: "now-title", text: hadClasses ? "No more classes" : "Get your timetable" }),
        h("p", {
          className: "now-sub",
          text: hadClasses ? "Tap the bookmark on in4SIT when the new term is out." : "Open Setup to add the bookmark.",
        }),
      ]);
      return;
    }

    const { event, isNow } = found;
    const room = parseRoom(event.location);
    const isExam = event.kind === "exam";
    const title = isExam ? `${event.title} exam` : event.title;
    const sub = isExam
      ? [event.code, "Exam", event.seat && `seat ${event.seat}`]
      : [event.code, describeClass(event)];

    signHead.textContent = isNow ? "Happening now" : "Up next";
    sign.style.setProperty("--c", timetable.colors.get(event.code));
    replaceChildren(sign, [
      h("span", { className: `badge${isNow ? " live" : ""}`, text: badgeText(event, isNow, now) }),
      h("p", { className: "now-title", text: title }),
      h("p", { className: "now-sub", text: sub.filter(Boolean).join(" · ") }),
      h("div", { className: "room-line" }, [
        pinIcon(),
        h("div", {}, [
          h("b", { className: "room-code", text: room.code }),
          room.detail && h("span", { className: "room-detail", text: room.detail }),
        ]),
      ]),
      progress(event, isNow, now),
    ]);
  }

  function renderDays(timetable, selectedDay, todayDay) {
    const monday = mondayOf(selectedDay);
    const hasWeekend = timetable.byDay.has(addDays(monday, 5)) || timetable.byDay.has(addDays(monday, 6));
    const count = hasWeekend ? 7 : 5;

    const buttons = [];
    for (let i = 0; i < count; i++) {
      const day = addDays(monday, i);
      const events = timetable.byDay.get(day) ?? [];
      buttons.push(
        h(
          "button",
          {
            className: day === todayDay ? "today" : "",
            text: formatWeekday(day),
            attrs: {
              "data-day": day,
              "aria-pressed": String(day === selectedDay),
              "aria-label": `${formatLongDay(day)}, ${events.length} ${events.length === 1 ? "class" : "classes"}`,
            },
          },
          [
            h("b", { text: String(dayOfMonth(day)) }),
            h(
              "span",
              { className: "dots" },
              events.slice(0, 4).map((e) => h("span", { className: "dot", style: { "--c": timetable.colors.get(e.code) } })),
            ),
          ],
        ),
      );
    }
    replaceChildren(days, buttons);
  }

  function renderDayList(timetable, selectedDay, now) {
    const todayDay = toSingapore(new Date(now)).day;
    dayHeading.textContent = selectedDay === todayDay ? "Today" : formatLongDay(selectedDay);

    const events = timetable.byDay.get(selectedDay) ?? [];
    if (!events.length) {
      replaceChildren(dayList, [emptyRow("No classes.")]);
      return;
    }
    replaceChildren(
      dayList,
      events.map((event) => eventRow(event, timetable.colors.get(event.code), statusAt(event, now))),
    );
  }

  return { render };
}

function badgeText(event, isNow, now) {
  if (isNow) return `Now · ${formatDuration(minutesUntil(event.end, now))} left`;
  const at = formatClock(event.startMinute);
  const todayDay = toSingapore(new Date(now)).day;
  if (event.day === todayDay) return `Next · in ${formatDuration(minutesUntil(event.start, now))}`;
  if (event.day === addDays(todayDay, 1)) return `Next · tomorrow at ${at}`;
  return `Next · ${formatShortDay(event.day)} at ${at}`;
}

/** A bar from start to end, filled up to now. Before a class starts: just its times. */
function progress(event, isNow, now) {
  const start = formatClock(event.startMinute);
  const end = formatClock(event.endMinute);
  if (!isNow) return h("div", { className: "prog", text: `${start} to ${end}` });

  const done = (now - Date.parse(event.start)) / (Date.parse(event.end) - Date.parse(event.start));
  return h("div", { className: "prog", attrs: { "aria-hidden": "true" } }, [
    start,
    h("div", { className: "prog-track" }, [
      h("div", { className: "prog-fill", style: { width: `${Math.round(Math.min(1, Math.max(0, done)) * 100)}%` } }),
    ]),
    end,
  ]);
}

function minutesUntil(iso, now) {
  return Math.max(1, Math.round((Date.parse(iso) - now) / 60_000));
}

function statusAt(event, now) {
  if (Date.parse(event.end) <= now) return "past";
  if (Date.parse(event.start) <= now) return "now";
  return "";
}

/** Map pin icon. */
function pinIcon() {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "i");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z");
  const circle = document.createElementNS(SVG, "circle");
  for (const [k, v] of Object.entries({ cx: "12", cy: "9.5", r: "2.5" })) circle.setAttribute(k, v);
  svg.append(path, circle);
  return svg;
}
