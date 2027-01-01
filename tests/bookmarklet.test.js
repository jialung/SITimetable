/**
 * Checks the loader bookmark, then runs the real bookmarklet.js against
 * cut-down copies of the in4SIT pages, and reads back what it sends.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { parseHTML } from "linkedom";
import { buildBookmarkletHref } from "../js/bookmarklet-link.js";
import { decodePayload } from "../js/transfer.js";

const SITE = "https://example.test/sitimetable/";
const IN4SIT = "in4sit.singaporetech.edu.sg";
const CLASS_PAGE = `https://${IN4SIT}/psc/CSSISSTD_4/EMPLOYEE/SA/c/SA_LEARNER_SERVICES.SSR_SSENRL_LIST.GBL`;
const EXAM_PAGE = `https://${IN4SIT}/psc/CSSISSTD/EMPLOYEE/SA/c/N_MANAGE_EXAMS.N_ES_SS_STDNT_TT.GBL`;

const SCRIPT_URL = `${SITE}bookmarklet/bookmarklet.js`;
const source = readFileSync(new URL("../bookmarklet/bookmarklet.js", import.meta.url), "utf8");
const loaderHref = buildBookmarkletHref(SITE);
const loaderCode = decodeURIComponent(loaderHref.slice("javascript:".length));
const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");

/**
 * Run the bookmark on a page.
 * @returns {Promise<{ url: string | null, popups: string[] }>} where it sent the browser, and any popups
 */
function runBookmark(html, pageUrl) {
  const { document } = parseHTML(html);
  Object.defineProperty(document, "location", { value: { href: pageUrl } });
  // As if the loader added it: the script reads the site's address from its own URL.
  Object.defineProperty(document, "currentScript", { value: { src: `${SCRIPT_URL}?1767279600000` } });
  const popups = [];

  return new Promise((resolve) => {
    const context = vm.createContext({
      document,
      location: {
        hostname: new URL(pageUrl).hostname,
        set href(url) {
          resolve({ url, popups });
        },
      },
      alert: (message) => {
        popups.push(message);
        resolve({ url: null, popups });
      },
      confirm: (message) => {
        popups.push(message);
        return false; // say no, so the bookmark stays on the page
      },
      Blob, Response, TextEncoder, CompressionStream, btoa,
    });
    vm.runInContext(source, context);
    setTimeout(() => resolve({ url: null, popups }), 200); // it stopped without leaving the page
  });
}

async function sentPayload(result) {
  assert.ok(result.url?.startsWith(SITE + "#z"), `sent to ${result.url}`);
  return decodePayload(result.url.slice(SITE.length));
}

test("the loader is short enough for Android Chrome", () => {
  assert.ok(loaderHref.length < 600, `${loaderHref.length} characters`);
});

test("the loader adds bookmarklet.js from the site, fresh and without a referrer", () => {
  const added = [];
  const context = vm.createContext({
    Date,
    alert: () => {},
    document: {
      createElement: (tag) => ({ tag }),
      head: { appendChild: (element) => added.push(element) },
    },
  });
  vm.runInContext(loaderCode, context);

  assert.equal(added.length, 1);
  const [script] = added;
  assert.equal(script.tag, "script");
  assert.match(script.src, new RegExp(`^${SCRIPT_URL.replace(/[.?/]/g, "\\$&")}\\?\\d+$`));
  assert.equal(script.referrerPolicy, "no-referrer");
  assert.equal(typeof script.onerror, "function");
});

test("reads classes and sends them to the site", async () => {
  const payload = await sentPayload(await runBookmark(fixture("class-schedule.html"), CLASS_PAGE));
  assert.equal(payload.kind, "classes");
  assert.equal(payload.items.length, 3, "the TBA row is skipped");

  const [first, second, third] = payload.items;
  assert.deepEqual(first, {
    c: "ABC 1001 - Example Module",
    s: "P1",
    t: "Laboratory",
    a: "2027-01-07T03:00:00.000Z",
    b: "2027-01-07T05:00:00.000Z",
    l: "X1-02-03-SR100",
    p: "LECTURER ONE; LECTURER TWO",
    n: "",
  });
  assert.equal(second.s, "P1", "an empty section means the same as the row above");
  assert.equal(second.a, "2027-01-14T03:00:00.000Z");
  assert.equal(third.p, "DOE, JANE; LECTURER THREE", "a comma inside a name is kept");
});

test("reads exams", async () => {
  const payload = await sentPayload(await runBookmark(fixture("exam-timetable.html"), EXAM_PAGE));
  assert.equal(payload.kind, "exams");
  assert.deepEqual(payload.items, [
    {
      c: "ABC 1001 - Example Module",
      a: "2027-04-14T01:00:00.000Z",
      b: "2027-04-14T03:00:00.000Z",
      l: "X1-01-01-Hall 1",
      n: "42",
      s: "",
      t: "",
      p: "",
    },
  ]);
});

test("off in4SIT, it offers to open in4SIT", async () => {
  const { url, popups } = await runBookmark("<html><body></body></html>", "https://example.com/");
  assert.equal(url, null);
  assert.match(popups[0], /open the in4SIT class schedule/);
});

test("on in4SIT but not a timetable page, it offers to go to one", async () => {
  const { url, popups } = await runBookmark("<html><body></body></html>", `https://${IN4SIT}/psc/home`);
  assert.equal(url, null);
  assert.match(popups[0], /this page has no timetable/);
});
