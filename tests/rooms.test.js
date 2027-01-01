import assert from "node:assert/strict";
import { test } from "node:test";
import { isOnline, parseRoom } from "../js/rooms.js";

test("parseRoom reads SIT room codes", () => {
  assert.deepEqual(parseRoom("E1-02-03-SR100"), { code: "E1-02-03", detail: "Building E1, level 2, room 03, SR100" });
  assert.deepEqual(parseRoom("E1-05-12-Lectorial 3"), { code: "E1-05-12", detail: "Building E1, level 5, room 12, Lectorial 3" });
  assert.deepEqual(parseRoom("E1-07-21"), { code: "E1-07-21", detail: "Building E1, level 7, room 21" });
});

test("parseRoom keeps other text as is", () => {
  assert.deepEqual(parseRoom("Online"), { code: "Online", detail: "" });
  assert.deepEqual(parseRoom(""), { code: "Room not set", detail: "" });
});

test("isOnline", () => {
  assert.equal(isOnline("Online"), true);
  assert.equal(isOnline(" online "), true);
  assert.equal(isOnline("E1-07-21"), false);
});
