import { readFileSync } from 'node:fs';

const dataUrl = (name) => new URL(`../../data/${name}.json`, import.meta.url);

/** Reads a real data file as parsed JSON. */
export const readData = (name) => JSON.parse(readFileSync(dataUrl(name), 'utf8'));

/** Map-backed Storage double; `failOnSet` makes writes throw the given error. */
export function fakeStorage({ failOnSet } = {}) {
  const map = new Map();
  return {
    map,
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem(key, value) {
      if (failOnSet) throw failOnSet;
      map.set(key, String(value));
    },
    removeItem: (key) => void map.delete(key),
  };
}

/** Logger double that records calls instead of printing. */
export function fakeLogger() {
  const calls = { warn: [], error: [] };
  return { calls, warn: (...a) => calls.warn.push(a), error: (...a) => calls.error.push(a) };
}

/**
 * fetch double serving the real data files. `overrides` maps a file name to a replacement:
 * a status number, 'malformed', 'network', or an object/array served as JSON.
 */
export function fakeFetch(overrides = {}) {
  const calls = [];
  const fn = async (url) => {
    calls.push(url);
    const name = String(url).split('/').pop().replace('.json', '');
    const override = overrides[name];
    if (override === 'network') throw new TypeError('Failed to fetch');
    if (typeof override === 'number') return { ok: false, status: override, json: async () => ({}) };
    if (override === 'malformed') return { ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token'); } };
    const body = override ?? JSON.parse(readFileSync(dataUrl(name), 'utf8'));
    return { ok: true, status: 200, json: async () => structuredClone(body) };
  };
  fn.calls = calls;
  return fn;
}
