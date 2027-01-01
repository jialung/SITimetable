/**
 * Setup view: the bookmark, steps for each device, and the saved-data box.
 */
import { byId } from "../dom.js";
import { loadBookmarkletHref } from "../bookmarklet-link.js";
import { formatStamp } from "../time.js";

/** @returns {"pc" | "ios" | "android"} */
function detectDevice() {
  const ua = navigator.userAgent;
  const isIPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || isIPadOS) return "ios";
  if (/Android/.test(ua)) return "android";
  return "pc";
}

/** @param {{ onClear: () => void, onError: (message: string) => void }} actions */
export function createSetupView({ onClear, onError }) {
  const link = byId("bm-link");
  const linkHint = byId("bm-hint");
  const code = byId("bm-code");
  const copied = byId("copied");
  const deviceTabs = [...byId("device-tabs").querySelectorAll("button")];
  const dataBox = byId("data-box");
  const updated = byId("updated");

  deviceTabs.forEach((tab) => tab.addEventListener("click", () => showDevice(tab.dataset.dev)));
  showDevice(detectDevice());

  loadBookmarkletHref().then(
    (href) => {
      link.href = href;
      code.value = href;
    },
    (error) => onError(error.message),
  );

  link.addEventListener("click", (e) => {
    // Clicking it here does nothing useful. Say so beside the button.
    e.preventDefault();
    linkHint.textContent = "Drag it, don't click it. Then click it on the in4SIT page.";
  });

  byId("copy").addEventListener("click", copyCode);

  byId("clear").addEventListener("click", () => {
    if (confirm("Delete your timetable from this browser?")) onClear();
  });

  function showDevice(device) {
    for (const tab of deviceTabs) tab.setAttribute("aria-selected", String(tab.dataset.dev === device));
    for (const block of document.querySelectorAll("#view-setup [data-dev]:not(button)")) {
      block.hidden = !block.dataset.dev.split(" ").includes(device);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code.value);
      copied.hidden = false;
    } catch {
      // No clipboard access (old browser, or not HTTPS): open the code so the user can copy it.
      code.closest("details").open = true;
      code.select();
    }
  }

  /** @param {import("../timetable.js").Timetable} timetable */
  function render(timetable) {
    dataBox.hidden = !timetable.hasData;
    const lines = [];
    if (timetable.updated.classes) lines.push(`Classes from ${formatStamp(timetable.updated.classes)}.`);
    if (timetable.updated.exams) lines.push(`Exams from ${formatStamp(timetable.updated.exams)}.`);
    updated.textContent = lines.join(" ");
  }

  return { render };
}
