import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Reads the real design tokens and checks WCAG 2.1 contrast of the pairs the interface uses (IDENTIDAD §4.2).
const css = readFileSync(new URL('../../css/tokens.css', import.meta.url), 'utf8');

function declarations(block) {
  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}
const rootBlock = css.slice(css.indexOf(':root {'), css.indexOf('@media (min-width: 641px)'));
const darkBlock = css.slice(css.indexOf('[data-theme="dark"] {'));
const light = declarations(rootBlock);
const dark = { ...light, ...declarations(darkBlock) };

function resolve(theme, name, depth = 0) {
  const value = theme[name];
  assert.ok(value, `token ${name} is not defined`);
  const ref = /^var\((--[\w-]+)\)$/.exec(value);
  if (ref && depth < 10) return resolve(theme, ref[1], depth + 1);
  return value;
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const contrast = (theme, fg, bg) => ratio(resolve(theme, fg), resolve(theme, bg));

// [foreground, background, minimum ratio]: 4.5 for text, 3 for focus rings and large graphics.
const PAIRS = [
  ['--color-text', '--color-bg', 4.5], ['--color-text', '--color-surface', 4.5],
  ['--color-text-muted', '--color-bg', 4.5], ['--color-text-muted', '--color-surface', 4.5],
  ['--rojo-700', '--color-bg', 4.5], ['--rojo-700', '--color-surface', 4.5],
  ['--color-primary', '--color-bg', 4.5], ['--color-on-primary', '--color-primary', 4.5],
  ['--color-danger', '--color-bg', 4.5], ['--color-danger', '--rojo-50', 4.5], ['--rojo-800', '--rojo-50', 4.5],
  ['--color-success', '--color-bg', 4.5], ['--pino-900', '--pino-100', 4.5],
  ['--color-warning', '--color-bg', 4.5],
  ['--color-on-accent', '--color-accent', 4.5],
  ['--on-solid', '--solid-red', 4.5], ['--on-solid', '--solid-red-strong', 4.5], ['--on-solid', '--solid-green', 4.5],
  ['--on-night', '--night', 4.5],
  ['--color-focus', '--color-bg', 3], ['--color-focus', '--color-surface', 3],
];

describe('theme contrast (WCAG 2.1 AA)', () => {
  for (const [name, theme] of [['light', light], ['dark', dark]]) {
    for (const [fg, bg, min] of PAIRS) {
      it(`${name}: ${fg} on ${bg} is at least ${min}:1`, () => {
        const value = contrast(theme, fg, bg);
        assert.ok(value >= min, `${fg} on ${bg} is ${value.toFixed(2)}:1`);
      });
    }
  }

  it('matches the IDENTIDAD table for the main light pair', () => {
    assert.ok(Math.abs(ratio('#1E1B19', '#FAF8F6') - 16.17) < 0.05);
    assert.ok(Math.abs(ratio('#5E5750', '#FAF8F6') - 6.71) < 0.05);
  });
});
