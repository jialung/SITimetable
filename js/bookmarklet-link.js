/**
 * Makes the "javascript:" bookmark from bookmarklet/bookmarklet.js.
 *
 * The source stays readable in the repo. Here we drop its block comments and
 * indentation, put in the site's own address, and URL-encode it. So the bookmark
 * always points to wherever the site is hosted, with no build step.
 *
 * Rule for bookmarklet.js: use only block comments. Line comments would swallow
 * code if a browser ever joins the lines.
 */

const SITE_PLACEHOLDER = "__SITE__";

/**
 * @param {string} source Contents of bookmarklet/bookmarklet.js.
 * @param {string} siteUrl Where the site lives, like "https://example.github.io/sitimetable/".
 * @returns {string} "javascript:..."
 */
export function buildBookmarkletHref(source, siteUrl) {
  if (!source.includes(SITE_PLACEHOLDER)) throw new Error("bookmarklet.js has no __SITE__ placeholder");
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n")
    .replace(SITE_PLACEHOLDER, JSON.stringify(siteUrl).slice(1, -1));
  return "javascript:" + encodeURIComponent(code);
}

/** @returns {Promise<string>} */
export async function loadBookmarkletHref() {
  const response = await fetch("bookmarklet/bookmarklet.js", { cache: "no-cache" });
  if (!response.ok) throw new Error("The bookmark code did not load. Reload the page.");
  return buildBookmarkletHref(await response.text(), location.origin + location.pathname);
}
