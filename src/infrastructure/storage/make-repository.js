import { STORAGE_VERSION } from '../../shared/storage-keys.js';

/**
 * Small helper shared by the storage repositories: a typed load/save pair for one key.
 * @template T
 * @param {ReturnType<typeof import('./versioned-storage.js').createVersionedStorage>} storage
 * @param {string} key
 * @param {{ fallback: () => T, validate: (data: unknown) => boolean }} options
 */
export function makeKeyAccess(storage, key, { fallback, validate }) {
  return {
    /** @returns {T} */
    load: () => storage.read(key, { version: STORAGE_VERSION, fallback, validate }),
    /** @param {T} data */
    save: (data) => storage.write(key, data, STORAGE_VERSION),
    clear: () => storage.remove(key),
  };
}

export const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
export const isPositiveInt = (v) => Number.isInteger(v) && v >= 1;

/**
 * Highest daily sequence already used for a document number such as `COT-20261203-007`.
 * @param {string[]} numbers
 * @param {string} dateKey `AAAAMMDD`
 * @returns {number}
 */
export function lastSequenceOf(numbers, dateKey) {
  let last = 0;
  for (const number of numbers) {
    const match = /^[A-Z]+-(\d{8})-(\d+)$/.exec(number);
    if (match && match[1] === dateKey) last = Math.max(last, Number(match[2]));
  }
  return last;
}
