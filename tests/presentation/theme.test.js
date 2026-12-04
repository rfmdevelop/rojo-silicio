import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTheme, createThemeController } from '../../src/presentation/theme.js';

function setup({ saved = null, prefersDark = false } = {}) {
  let stored = saved;
  const listeners = [];
  const attrs = {};
  const clicks = [];
  const messages = [];
  const button = { attrs: {}, innerHTML: '', setAttribute(k, v) { this.attrs[k] = v; }, addEventListener: (type, fn) => clicks.push(fn) };
  const mediaQuery = { matches: prefersDark, addEventListener: (type, fn) => listeners.push(fn) };
  const controller = createThemeController({
    preferences: { loadTheme: () => stored, saveTheme: (v) => { stored = v; } },
    root: { setAttribute: (k, v) => { attrs[k] = v; } },
    button, mediaQuery, announce: (m) => messages.push(m),
  });
  return { controller, attrs, button, messages, stored: () => stored, click: () => clicks[0](), system: (dark) => { mediaQuery.matches = dark; listeners[0](); } };
}

describe('theme', () => {
  it('uses the saved choice, else the system preference (RF-OP-03)', () => {
    assert.equal(resolveTheme('dark', false), 'dark');
    assert.equal(resolveTheme('light', true), 'light');
    assert.equal(resolveTheme(null, true), 'dark');
    assert.equal(resolveTheme(null, false), 'light');
  });

  it('applies the theme at start and names the action on the button', () => {
    const s = setup({ prefersDark: true });
    assert.equal(s.attrs['data-theme'], 'dark');
    assert.equal(s.button.attrs['aria-label'], 'Activar modo claro');
  });

  it('toggles, saves the choice and announces it', () => {
    const s = setup();
    s.click();
    assert.equal(s.attrs['data-theme'], 'dark');
    assert.equal(s.stored(), 'dark');
    assert.equal(s.button.attrs['aria-label'], 'Activar modo claro');
    assert.deepEqual(s.messages, ['Modo oscuro activado.']);
    s.click();
    assert.equal(s.attrs['data-theme'], 'light');
    assert.equal(s.stored(), 'light');
  });

  it('follows the system only while nothing is saved', () => {
    const free = setup();
    free.system(true);
    assert.equal(free.attrs['data-theme'], 'dark');
    const chosen = setup({ saved: 'light' });
    chosen.system(true);
    assert.equal(chosen.attrs['data-theme'], 'light');
  });
});
