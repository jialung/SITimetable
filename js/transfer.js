/**
 * The link payload: how the bookmarklet hands the timetable to the site.
 *
 * The bookmarklet opens   <site>#<token>
 *   token = "z" + base64url(deflate-raw(JSON))   normal case
 *         | "j" + base64url(JSON)                when the browser has no CompressionStream
 *
 * JSON = {
 *   v: 1,                         PAYLOAD_VERSION
 *   k: "classes" | "exams",       which page it came from
 *   at: ISO time of the scrape,
 *   items: StoredItem[]
 * }
 *
 * StoredItem (short keys keep the link short):
 *   c  course, "ABC 1001 - Example Module"
 *   a  start, ISO UTC
 *   b  end, ISO UTC
 *   l  location, "E1-02-03-SR100" or "Online"
 *   s  section, "P3"                 (classes)
 *   t  type, "Laboratory"            (classes)
 *   p  instructors, "A; B"           (classes)
 *   n  seat number                   (exams)
 *
 * The encoder lives in bookmarklet/bookmarklet.js. Change both sides together.
 * Everything after "#" stays in the browser: it is never sent to a server.
 */
import { PAYLOAD_VERSION } from "./config.js";

/** @typedef {{ c: string, a: string, b: string, l: string, s: string, t: string, p: string, n: string }} StoredItem */
/** @typedef {{ kind: "classes" | "exams", at: string, items: StoredItem[] }} Payload */

const KINDS = ["classes", "exams"];
const MAX_TEXT = 300;

/** Thrown when a link looks like a payload but cannot be read. The message is shown to the user. */
export class PayloadError extends Error {}

/** @param {string} hash location.hash, with or without "#" @returns {boolean} */
export function hasPayload(hash) {
  const token = hash.replace(/^#/, "");
  return token.length > 1 && (token[0] === "z" || token[0] === "j");
}

/**
 * @param {string} hash location.hash
 * @returns {Promise<Payload>}
 * @throws {PayloadError}
 */
export async function decodePayload(hash) {
  const token = hash.replace(/^#/, "");
  let json;
  try {
    const bytes = fromBase64Url(token.slice(1));
    json = token[0] === "z" ? await inflate(bytes) : new TextDecoder().decode(bytes);
  } catch (error) {
    if (error instanceof PayloadError) throw error;
    throw new PayloadError("the link is cut off or broken. Tap the bookmark again on in4SIT.");
  }
  return validate(JSON.parse(json));
}

/**
 * The same encoding the bookmarklet uses. The site does not need it; tests do.
 * @param {{ v: number, k: string, at: string, items: object[] }} payload
 * @returns {Promise<string>} token, without "#"
 */
export async function encodePayload(payload) {
  const raw = new TextEncoder().encode(JSON.stringify(payload));
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  return "z" + toBase64Url(new Uint8Array(await new Response(stream).arrayBuffer()));
}

/** Check the shape and keep only known fields, as bounded strings. */
function validate(raw) {
  if (!raw || raw.v !== PAYLOAD_VERSION || !KINDS.includes(raw.k) || !Array.isArray(raw.items)) {
    throw new PayloadError("the data is from another version. Copy the new bookmark code from Setup.");
  }
  const items = raw.items.filter(isValidItem).map((item) => ({
    c: text(item.c),
    a: item.a,
    b: item.b,
    l: text(item.l),
    s: text(item.s),
    t: text(item.t),
    p: text(item.p),
    n: text(item.n),
  }));
  const at = typeof raw.at === "string" && !Number.isNaN(Date.parse(raw.at)) ? raw.at : new Date().toISOString();
  return { kind: raw.k, at, items };
}

function isValidItem(item) {
  return (
    item &&
    typeof item.c === "string" &&
    typeof item.a === "string" &&
    typeof item.b === "string" &&
    !Number.isNaN(Date.parse(item.a)) &&
    !Number.isNaN(Date.parse(item.b))
  );
}

function text(value) {
  return typeof value === "string" ? value.slice(0, MAX_TEXT) : "";
}

async function inflate(bytes) {
  if (typeof DecompressionStream === "undefined") {
    throw new PayloadError("this browser is too old. Update it and try again.");
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).text();
}

function fromBase64Url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  return Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
}

function toBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
