/**
 * Entry point. Reads any timetable in the link, then wires the tabs and views.
 *
 * Data flow:
 *   link #payload -> transfer.decodePayload -> storage.savePayload
 *   storage.loadSaved -> timetable.buildTimetable -> views render(timetable, state, now)
 */
import { BREAKPOINTS } from "./config.js";
import { byId, downloadFile } from "./dom.js";
import { buildCalendar } from "./ics.js";
import { createState, startDay } from "./state.js";
import { clearSaved, loadSaved, savePayload } from "./storage.js";
import { addDays, formatClock, formatShortDay, toSingapore, today } from "./time.js";
import { buildTimetable } from "./timetable.js";
import { PayloadError, decodePayload, hasPayload } from "./transfer.js";
import { createExamsView } from "./views/exams.js";
import { createMonthView } from "./views/month.js";
import { createSetupView } from "./views/setup.js";
import { createTodayView } from "./views/today.js";
import { createWeekView } from "./views/week.js";

const VIEWS = ["today", "week", "exams", "setup"];
const combined = window.matchMedia(BREAKPOINTS.combined);
const sideBySide = window.matchMedia(BREAKPOINTS.sideBySide);

const notice = byId("notice");
const tabs = byId("tabs");
const clock = byId("clock");

let timetable = buildTimetable(loadSaved());
const state = createState(timetable);

const month = createMonthView({ onSelectDay: selectDay });
const views = {
  today: createTodayView({ onSelectDay: selectDay }),
  week: createWeekView({ onShiftWeek: shiftWeek, onToday: () => selectDay(today()), onPick: togglePick }),
  exams: createExamsView(),
  setup: createSetupView({ onClear: clearTimetable, onError: showNotice }),
};

/* ---------- Actions ---------- */

function selectDay(day) {
  state.selectedDay = day;
  render();
}

/** Week arrows move the picked day too, so Today and the grid show the same week. */
function shiftWeek(weeks) {
  state.selectedDay = addDays(state.selectedDay, weeks * 7);
  state.pickedEventId = null;
  render();
}

function togglePick(eventId) {
  state.pickedEventId = state.pickedEventId === eventId ? null : eventId;
  render();
}

function openView(view) {
  showNotice(""); // A notice is about what just happened; it goes when you move on.
  state.view = view;
  render();
}

function clearTimetable() {
  clearSaved();
  reload();
  state.view = "setup";
  render();
  showNotice("Timetable deleted.");
}

function reload() {
  timetable = buildTimetable(loadSaved());
  state.selectedDay = startDay(timetable);
  state.pickedEventId = null;
}

/* ---------- Rendering ---------- */

/** From tablet width up, Today and Week share one tab. */
function visibleViews() {
  if (combined.matches && (state.view === "today" || state.view === "week")) return ["today", "week"];
  return [state.view];
}

function render() {
  const visible = visibleViews();
  const activeTab = visible.includes("today") ? "today" : state.view;
  const now = Date.now();

  tabs.hidden = !timetable.hasData;
  document.body.classList.toggle("has-tabs", timetable.hasData); // room for the bottom tab bar
  byId("tab-today-label").textContent = combined.matches ? "Timetable" : "Today";
  byId("tab-setup-label").textContent = timetable.hasData ? "Settings" : "Setup";
  for (const tab of tabs.querySelectorAll("button")) tab.setAttribute("aria-selected", String(tab.dataset.view === activeTab));
  for (const view of VIEWS) byId(`view-${view}`).hidden = !visible.includes(view);

  byId("ics-classes").disabled = timetable.classes.length === 0;
  byId("ics-classes").textContent = `Download all ${timetable.classes.length} classes (.ics)`;
  byId("ics-exams").textContent = `Download all ${timetable.exams.length} ${timetable.exams.length === 1 ? "exam" : "exams"} (.ics)`;

  const focusKey = focusedItem();
  for (const view of visible) views[view].render(timetable, state, now);
  month.render(timetable, state, now); // sidebar, PC only (CSS hides it on smaller screens)
  restoreFocus(focusKey);
}

/** Rendering swaps the day buttons and class blocks. Remember which one had keyboard focus. */
function focusedItem() {
  const { day, event } = document.activeElement?.dataset ?? {};
  if (event) return `[data-event="${CSS.escape(event)}"]`;
  if (day) return `[data-day="${CSS.escape(day)}"]`;
  return null;
}

function restoreFocus(selector) {
  if (selector && !document.activeElement?.matches(selector)) document.querySelector(selector)?.focus();
}

/**
 * What the week grid's row height depends on. Phones fire resize when the address bar
 * slides away; only redraw when this changes.
 */
function layoutSize() {
  return sideBySide.matches ? `side:${window.innerHeight}` : `stacked:${window.innerWidth >= 700}`;
}

function renderClock() {
  const now = toSingapore(new Date());
  clock.textContent = `${formatShortDay(now.day)}, ${formatClock(now.minutes)}`;
}

function showNotice(message) {
  notice.textContent = message;
  notice.hidden = !message;
}

/* ---------- Start ---------- */

async function importFromLink() {
  if (!hasPayload(location.hash)) return;
  const hash = location.hash;
  history.replaceState(null, "", location.pathname + location.search); // Take the data out of the address bar.
  try {
    const payload = await decodePayload(hash);
    savePayload(payload);
    reload();
    state.view = payload.kind === "exams" ? "exams" : "today";
    const count = payload.items.length;
    if (payload.kind === "classes") showNotice(`Got ${count} classes.`);
    else showNotice(count ? `Got ${count} ${count === 1 ? "exam" : "exams"}.` : "Got your exam page. SIT lists no exams yet.");
  } catch (error) {
    const reason = error instanceof PayloadError ? error.message : "the data looks wrong. Tap the bookmark again on in4SIT.";
    showNotice(`Could not read the timetable: ${reason}`);
  }
}

function wireEvents() {
  for (const tab of tabs.querySelectorAll("button")) tab.addEventListener("click", () => openView(tab.dataset.view));

  byId("ics-classes").addEventListener("click", () =>
    downloadFile("SIT-classes.ics", buildCalendar(timetable.classes, { name: "SIT Classes" }), "text/calendar;charset=utf-8"),
  );
  byId("ics-exams").addEventListener("click", () =>
    downloadFile("SIT-exams.ics", buildCalendar(timetable.exams, { name: "SIT Exams" }), "text/calendar;charset=utf-8"),
  );

  combined.addEventListener("change", render);
  sideBySide.addEventListener("change", render);
  let resizeTimer;
  let lastSize = layoutSize();
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const size = layoutSize();
      if (size === lastSize) return;
      lastSize = size;
      render();
    }, 150);
  });

  // Keep the clock, the sign and the now line current.
  setInterval(() => {
    renderClock();
    render();
  }, 60_000);
}

async function start() {
  wireEvents();
  renderClock();
  await importFromLink();
  render();
}

start();
