import assert from "node:assert/strict";
import { test } from "node:test";
import { PayloadError, decodePayload, encodePayload, hasPayload } from "../js/transfer.js";

// Made-up class.
const item = { c: "ABC 1001 - Example Module", a: "2027-01-07T03:00:00.000Z", b: "2027-01-07T05:00:00.000Z", l: "X1-02-03-SR100", s: "P1", t: "Laboratory", p: "A; B" };

test("hasPayload", () => {
  assert.equal(hasPayload("#zabc"), true);
  assert.equal(hasPayload("#jabc"), true);
  assert.equal(hasPayload(""), false);
  assert.equal(hasPayload("#top"), false);
});

test("round trip", async () => {
  const token = await encodePayload({ v: 1, k: "classes", at: "2027-01-01T13:00:00.000Z", items: [item] });
  const payload = await decodePayload("#" + token);
  assert.equal(payload.kind, "classes");
  assert.equal(payload.at, "2027-01-01T13:00:00.000Z");
  assert.deepEqual(payload.items, [{ ...item, n: "" }]);
});

test("uncompressed fallback (#j)", async () => {
  const json = JSON.stringify({ v: 1, k: "exams", at: "2027-01-01T13:00:00.000Z", items: [] });
  const token = "j" + Buffer.from(json).toString("base64url");
  const payload = await decodePayload(token);
  assert.equal(payload.kind, "exams");
  assert.deepEqual(payload.items, []);
});

test("drops bad items and unknown fields", async () => {
  const token = await encodePayload({
    v: 1,
    k: "classes",
    at: "x",
    items: [item, { c: "bad", a: "not a date", b: "" }, { ...item, evil: "<script>" }],
  });
  const payload = await decodePayload(token);
  assert.equal(payload.items.length, 2);
  assert.equal("evil" in payload.items[1], false);
  assert.ok(!Number.isNaN(Date.parse(payload.at)), "bad 'at' replaced by now");
});

test("rejects another version", async () => {
  const token = await encodePayload({ v: 99, k: "classes", at: "", items: [] });
  await assert.rejects(decodePayload(token), PayloadError);
});

test("rejects a broken link", async () => {
  await assert.rejects(decodePayload("#zzzzzz"), PayloadError);
});
