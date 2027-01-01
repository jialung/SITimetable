/** Exams view: one card per exam day. */
import { byId, h, replaceChildren } from "../dom.js";
import { formatLongDay } from "../time.js";
import { emptyRow, eventRow } from "./event-row.js";

export function createExamsView() {
  const list = byId("exam-list");
  const downloadButton = byId("ics-exams");

  /** @param {import("../timetable.js").Timetable} timetable */
  function render(timetable) {
    const { exams } = timetable;
    downloadButton.hidden = exams.length === 0;

    if (!timetable.updated.exams) {
      replaceChildren(list, [card([emptyRow("No exams yet. Open View My Exam Timetable on in4SIT, then tap the bookmark.")])]);
      return;
    }
    if (!exams.length) {
      replaceChildren(list, [card([emptyRow("SIT lists no exams for you yet. Check again nearer exam weeks.")])]);
      return;
    }

    const byDay = new Map(); // Not Map.groupBy: it needs iOS 17.4.
    for (const exam of exams) {
      if (!byDay.has(exam.day)) byDay.set(exam.day, []);
      byDay.get(exam.day).push(exam);
    }
    replaceChildren(
      list,
      [...byDay].map(([day, dayExams]) =>
        h("div", { className: "exam-day" }, [
          h("h2", { className: "sec", text: formatLongDay(day) }),
          card(dayExams.map((exam) => eventRow(exam, timetable.colors.get(exam.code)))),
        ]),
      ),
    );
  }

  return { render };
}

/** @param {Node[]} children */
function card(children) {
  return h("div", { className: "card agenda" }, children);
}
