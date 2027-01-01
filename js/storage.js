/**
 * Saved timetable, kept only in this browser's localStorage.
 *
 * Shape: { classes?: { at, items }, exams?: { at, items } }
 * Items are StoredItem objects as described in transfer.js.
 */
import { STORAGE_KEY } from "./config.js";

/** @typedef {import("./transfer.js").StoredItem} StoredItem */
/** @typedef {{ at: string, items: StoredItem[] }} SavedList */
/** @typedef {{ classes?: SavedList, exams?: SavedList }} Saved */

/** @returns {Saved} */
export function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {}; // Bad or missing data: start fresh.
  }
}

/**
 * Replace one list (classes or exams) and keep the other.
 * @param {import("./transfer.js").Payload} payload
 */
export function savePayload(payload) {
  const saved = loadSaved();
  saved[payload.kind] = { at: payload.at, items: payload.items };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
}

export function clearSaved() {
  localStorage.removeItem(STORAGE_KEY);
}
