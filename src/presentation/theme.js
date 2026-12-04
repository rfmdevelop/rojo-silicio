import { icon } from './lib/icons.js';

/**
 * Theme to use: the saved choice, or the operating system preference when there is none (RF-OP-03).
 * @param {'light' | 'dark' | null} saved
 * @param {boolean} systemPrefersDark
 * @returns {'light' | 'dark'}
 */
export function resolveTheme(saved, systemPrefersDark) {
  if (saved === 'light' || saved === 'dark') return saved;
  return systemPrefersDark ? 'dark' : 'light';
}

/**
 * Header toggle: applies `data-theme` to the root, saves the choice and follows the system while nothing is saved.
 * @param {{ preferences: Pick<import('../application/ports.js').PreferencesRepository, 'loadTheme' | 'saveTheme'>, root: { setAttribute(name: string, value: string): void }, button: HTMLElement, mediaQuery: { matches: boolean, addEventListener(type: 'change', listener: () => void): void }, announce: (message: string) => void }} deps
 */
export function createThemeController({ preferences, root, button, mediaQuery, announce }) {
  let current = resolveTheme(preferences.loadTheme(), mediaQuery.matches);

  function apply(theme) {
    current = theme;
    root.setAttribute('data-theme', theme);
    // The button names the action: from light it offers dark, and the other way round.
    button.setAttribute('aria-label', theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro');
    button.innerHTML = String(icon(theme === 'dark' ? 'sun' : 'moon'));
  }

  button.addEventListener('click', () => {
    const next = current === 'dark' ? 'light' : 'dark';
    preferences.saveTheme(next);
    apply(next);
    announce(next === 'dark' ? 'Modo oscuro activado.' : 'Modo claro activado.');
  });
  mediaQuery.addEventListener('change', () => {
    if (preferences.loadTheme() === null) apply(resolveTheme(null, mediaQuery.matches));
  });
  apply(current);
  return { current: () => current };
}
