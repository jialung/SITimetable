import assert from "node:assert/strict";
import { test } from "node:test";
import { MODULE_COLORS } from "../js/config.js";
import { buildTimetable, currentOrNext, describeClass } from "../js/timetable.js";

// Made-up classes.
const cls = (c, a, b) => ({ c, a, b, l: "X1-02-03", s: "P1", t: "Laboratory", p: "", n: "" });

const saved = {
  classes: {
    at: "2027-01-01T13:00:00.000Z",
    items: [
      cls("XYZ 2002 - Sample Topic", "2027-01-06T03:00:00.000Z", "2027-01-06T05:00:00.000Z"),
      cls("ABC 1001 - Example Module", "2027-01-06T01:00:00.000Z", "2027-01-06T03:00:00.000Z"),
    ],
  },
};

test("events get Singapore day and minutes, sorted by start", () => {
  const { classes } = buildTimetable(saved);
  assert.deepEqual(classes.map((e) => e.code), ["ABC 1001", "XYZ 2002"]);
  assert.equal(classes[0].day, "2027-01-06");
  assert.equal(classes[0].startMinute, 9 * 60);
  assert.equal(classes[0].title, "Example Module");
});

test("byDay and colors", () => {
  const t = buildTimetable(saved);
  assert.equal(t.byDay.get("2027-01-06").length, 2);
  assert.equal(t.colors.get("ABC 1001"), MODULE_COLORS[0]);
  assert.equal(t.colors.get("XYZ 2002"), MODULE_COLORS[1]);
});

test("hasData is true even when a list is empty", () => {
  assert.equal(buildTimetable({}).hasData, false);
  assert.equal(buildTimetable({ exams: { at: "x", items: [] } }).hasData, true);
});

test("currentOrNext", () => {
  const t = buildTimetable(saved);
  const at = (iso) => currentOrNext(t, Date.parse(iso));
  assert.equal(at("2027-01-06T02:20:00Z").event.code, "ABC 1001");
  assert.equal(at("2027-01-06T02:20:00Z").isNow, true);
  assert.equal(at("2027-01-06T03:00:00Z").event.code, "XYZ 2002"); // the first has just ended
  assert.equal(at("2027-01-05T00:00:00Z").isNow, false);
  assert.equal(at("2027-01-07T00:00:00Z"), null);
});

test("describeClass hides the ALL section", () => {
  assert.equal(describeClass({ type: "Laboratory", section: "P1" }), "Laboratory P1");
  assert.equal(describeClass({ type: "Lecture", section: "ALL" }), "Lecture");
});
