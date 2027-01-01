import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays,
  daysBetween,
  formatClock,
  formatDuration,
  formatHour,
  formatShortDay,
  formatWeekRange,
  mondayOf,
  toSingapore,
} from "../js/time.js";

test("toSingapore shifts UTC to UTC+8", () => {
  assert.deepEqual(toSingapore(new Date("2027-01-06T02:20:00Z")), { day: "2027-01-06", minutes: 10 * 60 + 20 });
  assert.deepEqual(toSingapore(new Date("2027-01-06T17:00:00Z")), { day: "2027-01-07", minutes: 60 });
});

test("day math crosses months and years", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-03-01", -1), "2027-02-28");
  assert.equal(daysBetween("2027-01-04", "2027-01-08"), 4);
});

test("mondayOf", () => {
  assert.equal(mondayOf("2027-01-06"), "2027-01-04"); // Wednesday
  assert.equal(mondayOf("2027-01-04"), "2027-01-04"); // Monday
  assert.equal(mondayOf("2027-01-10"), "2027-01-04"); // Sunday
});

test("formatting", () => {
  assert.equal(formatClock(9 * 60 + 5), "09:05");
  assert.equal(formatDuration(40), "40 min");
  assert.equal(formatDuration(125), "2 h 5 min");
  assert.equal(formatDuration(120), "2 h");
  assert.equal(formatHour(0), "12 AM");
  assert.equal(formatHour(9), "9 AM");
  assert.equal(formatHour(12), "12 PM");
  assert.equal(formatHour(17), "5 PM");
  assert.equal(formatShortDay("2027-01-06"), "Wed 6 Jan");
  assert.equal(formatWeekRange("2027-01-04"), "4 to 8 January 2027");
  assert.equal(formatWeekRange("2027-03-29"), "29 March to 2 April 2027");
});
