import assert from "node:assert/strict";
import { test } from "node:test";
import { MODULE_COLORS } from "../js/config.js";

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("white text on every module color meets WCAG AA", () => {
  for (const color of MODULE_COLORS) {
    const contrast = 1.05 / (luminance(color) + 0.05);
    assert.ok(contrast >= 4.5, `${color} gives ${contrast.toFixed(2)}:1`);
  }
});

/** @returns {{ hue: number, saturation: number }} HSL hue in degrees, saturation 0 to 1 */
function hsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return { hue: 0, saturation: 0 };
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { hue: (h * 60 + 360) % 360, saturation: d / (1 - Math.abs(max + min - 1)) };
}

test("no module color is red or pink (red is the now line)", () => {
  for (const color of MODULE_COLORS) {
    const { hue, saturation } = hsl(color);
    // Browns share red's hue but are dull, so only strong colors count.
    const reddish = (hue >= 320 || hue < 20) && saturation > 0.45;
    assert.ok(!reddish, `${color} (hue ${hue.toFixed(0)}, saturation ${saturation.toFixed(2)}) is too close to red`);
  }
});
