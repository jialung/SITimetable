/**
 * App-wide constants. Change values here, not in the modules that use them.
 */

/** All SIT times are Singapore time. The app shows them in this zone on every device. */
export const TIME_ZONE = "Asia/Singapore";

/** localStorage key. Bump the suffix if the stored shape changes. */
export const STORAGE_KEY = "sitt.v1";

/** Version of the link payload. Must match PAYLOAD_VERSION in bookmarklet/bookmarklet.js. */
export const PAYLOAD_VERSION = 1;

/**
 * Screen sizes. Keep these in sync with the media queries in css/layout.css.
 * combined:   Today and Week share one tab, stacked.
 * sideBySide: Today on the left, the week grid on the right, filling the window height.
 */
export const BREAKPOINTS = {
  combined: "(min-width: 760px)",
  sideBySide: "(min-width: 1024px)",
};

/**
 * Module colors, given out in order of module code.
 * No reds or pinks: red is kept for the "now" line in the week grid.
 * White text on each one meets WCAG AA (4.5:1). tests/config.test.js checks this.
 */
export const MODULE_COLORS = [
  "#2F6FEB", // blue
  "#12875F", // green
  "#7C4DEB", // violet
  "#A85A08", // orange
  "#0B7F8A", // teal
  "#4F6B12", // olive
  "#6D4C41", // brown
  "#4A5A6E", // slate
];

/** Week grid: always show at least these hours (24h clock). */
export const GRID_HOURS = { start: 8, end: 18 };
