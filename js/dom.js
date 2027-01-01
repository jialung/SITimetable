/** Small DOM helpers. Text always goes in through textContent, never innerHTML. */

/** @param {string} id @returns {HTMLElement} */
export function byId(id) {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id} in index.html`);
  return element;
}

/**
 * Create an element.
 * @param {string} tag
 * @param {{ className?: string, text?: string, attrs?: Record<string, string>, style?: Record<string, string> }} [options]
 * @param {(Node | string | null | false)[]} [children]
 */
export function h(tag, { className, text, attrs, style } = {}, children = []) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  for (const [name, value] of Object.entries(attrs ?? {})) element.setAttribute(name, value);
  // setProperty works for custom properties (--c) and is allowed by the page's CSP.
  for (const [name, value] of Object.entries(style ?? {})) element.style.setProperty(name, value);
  for (const child of children) {
    if (child) element.append(child);
  }
  return element;
}

/** Replace all children. @param {HTMLElement} parent @param {Node[]} children */
export function replaceChildren(parent, children) {
  parent.replaceChildren(...children.filter(Boolean));
}

/** Save text as a file download. */
export function downloadFile(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = h("a", { attrs: { href: url, download: filename } });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
