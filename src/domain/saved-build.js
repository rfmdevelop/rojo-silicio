import { dateKey } from './dates.js';

export const BUILD_NAME_MIN = 3;
export const BUILD_NAME_MAX = 40;

/**
 * Name rules (RF-24): 3 to 40 characters once trimmed.
 * @param {unknown} value
 * @returns {{ ok: true, name: string } | { ok: false, message: string }}
 */
export function validateBuildName(value) {
  const name = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (name.length < BUILD_NAME_MIN) return { ok: false, message: `El nombre debe tener al menos ${BUILD_NAME_MIN} caracteres.` };
  if (name.length > BUILD_NAME_MAX) return { ok: false, message: `El nombre no puede pasar de ${BUILD_NAME_MAX} caracteres.` };
  return { ok: true, name };
}

/**
 * Id `bld-AAAAMMDD-xxxx` with a short random suffix, never repeating an existing id.
 * @param {Date} now
 * @param {() => number} random Returns a number in [0, 1).
 * @param {Set<string> | string[]} taken
 */
export function newBuildId(now, random, taken) {
  const used = new Set(taken);
  for (;;) {
    const suffix = Array.from({ length: 4 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(random() * 36)]).join('');
    const id = `bld-${dateKey(now)}-${suffix}`;
    if (!used.has(id)) return id;
  }
}

/**
 * Record stored in `builds` (MODELADO §9.2). `budgetCents` becomes `budget` in whole Bs.
 * Prices are never stored.
 * @param {{ id: string, name: string, build: import('./build.js').Build, budgetCents: number | null, now: Date, createdAt?: string }} input
 */
export function toSavedBuild({ id, name, build, budgetCents, now, createdAt }) {
  const iso = now.toISOString();
  return {
    id,
    name,
    createdAt: createdAt ?? iso,
    updatedAt: iso,
    budget: budgetCents ? budgetCents / 100 : null,
    components: { ...build, storage: [...build.storage] },
  };
}

/**
 * Editor state of a saved record: the build (only known slots) and its budget in cents.
 * @param {any} saved
 * @param {import('./build.js').Build} empty
 */
export function fromSavedBuild(saved, empty) {
  const build = { ...empty };
  for (const slot of Object.keys(empty)) {
    const value = saved.components?.[slot];
    if (Array.isArray(empty[slot])) build[slot] = Array.isArray(value) ? [...value] : [];
    else build[slot] = typeof value === 'string' ? value : null;
  }
  return { build, budgetCents: saved.budget ? Math.round(saved.budget * 100) : null };
}
