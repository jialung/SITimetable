import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCalendar, escapeText, fold, icsTime, uid } from "../js/ics.js";
import { buildTimetable } from "../js/timetable.js";

// Made-up class.
const saved = {
  classes: {
    at: "2027-01-01T13:00:00.000Z",
    items: [
      { c: "ABC 1001 - Example Module", a: "2027-01-04T03:00:00.000Z", b: "2027-01-04T05:00:00.000Z", l: "Online", s: "ALL", t: "Lecture", p: "DOE, JANE; LECTURER THREE", n: "" },
    ],
  },
};

test("icsTime", () => {
  assert.equal(icsTime("2027-01-07T03:00:00.000Z"), "20270107T030000Z");
});

test("escapeText follows RFC 5545", () => {
  assert.equal(escapeText("a,b;c\\d\ne"), "a\\,b\\;c\\\\d\\ne");
});

test("fold keeps lines at 75 octets", () => {
  const folded = fold("DESCRIPTION:" + "x".repeat(200));
  for (const line of folded.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75);
  assert.equal(folded.replace(/\r\n /g, ""), "DESCRIPTION:" + "x".repeat(200));
});

test("UIDs match files made before the refactor", () => {
  // Expected value computed with the uid() of the first app.js, for the class above.
  const source = "ABC 1001 - Example Module|2027-01-04T03:00:00.000Z|2027-01-04T05:00:00.000Z|ALL|Lecture";
  assert.equal(uid(source), "72535df5a331ba1@sitimetable");
});

test("buildCalendar", () => {
  const { classes } = buildTimetable(saved);
  const ics = buildCalendar(classes, { name: "SIT Classes", now: new Date("2027-01-01T13:00:00Z") });
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.match(ics, /UID:72535df5a331ba1@sitimetable\r\n/);
  assert.match(ics, /DTSTART:20270104T030000Z\r\n/);
  assert.match(ics, /SUMMARY:ABC 1001 - Example Module - ALL - Lecture\r\n/);
  assert.match(ics, /DESCRIPTION:Profs\\nDOE\\, JANE\\; LECTURER THREE\r\n/);
});
