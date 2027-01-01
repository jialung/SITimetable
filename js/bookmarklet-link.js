/**
 * Makes the "javascript:" bookmark: a short loader that fetches
 * bookmarklet/bookmarklet.js from this site and runs it on the in4SIT page.
 *
 * Why a loader: Android Chrome cuts long bookmark URLs, and the full scraper is
 * about 8,700 characters once encoded. The loader is about 300. It also means a
 * fix to bookmarklet.js reaches students without them remaking the bookmark.
 *
 * Trade-off: whoever can change bookmarklet.js on the site controls code that
 * runs inside students' logged-in in4SIT sessions. Guard the repo that hosts it.
 */

const SCRIPT_PATH = "bookmarklet/bookmarklet.js";

/**
 * @param {string} siteUrl Where the site lives, like "https://example.github.io/sitimetable/".
 * @returns {string} "javascript:..."
 */
export function buildBookmarkletHref(siteUrl) {
  const src = JSON.stringify(new URL(SCRIPT_PATH, siteUrl).href);
  const code =
    "(()=>{const s=document.createElement('script');" +
    `s.src=${src}+'?'+Date.now();` + // skip the cache so a fix shows up at once
    "s.referrerPolicy='no-referrer';" + // don't tell the site which in4SIT page you are on
    "s.onerror=()=>alert('SITimetable: could not load. Check your connection and try again.');" +
    "document.head.appendChild(s)})()";
  return "javascript:" + encodeURIComponent(code);
}

/** @returns {Promise<string>} */
export async function loadBookmarkletHref() {
  return buildBookmarkletHref(location.origin + location.pathname);
}
