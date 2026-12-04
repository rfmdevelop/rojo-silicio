import { StorageError } from '../../domain/errors.js';

/** In-memory replacement used when LocalStorage is not available (for example, blocked by the browser). */
export function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => void map.set(key, String(value)),
    removeItem: (key) => void map.delete(key),
  };
}

/** Returns `localStorage`, or an in-memory fallback if reading it throws. */
export function resolveStorage() {
  try {
    const storage = globalThis.localStorage;
    if (storage) return storage;
  } catch {
    // Access can throw a SecurityError when storage is blocked.
  }
  return createMemoryStorage();
}

function isQuotaError(error) {
  return error?.name === 'QuotaExceededError' || error?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error?.code === 22 || error?.code === 1014;
}

/**
 * LocalStorage wrapper that stores every key as `{ "version": N, "data": ... }` (RNF-05).
 * Corrupt, invalid or unmigratable values reset the key to its default instead of breaking the app.
 * @param {{ storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>, onReset?: (key: string) => void, logger?: Pick<Console, 'warn'> }} [options]
 */
export function createVersionedStorage({ storage = resolveStorage(), onReset, logger = console } = {}) {
  /** @param {string} key @param {string} reason */
  function reset(key, reason) {
    logger.warn(`Stored value "${key}" was reset: ${reason}`);
    try {
      storage.removeItem(key);
    } catch {
      // Nothing else to do: the default value is returned anyway.
    }
    onReset?.(key);
  }

  return {
    /**
     * @template T
     * @param {string} key
     * @param {{ version: number, fallback: () => T, validate?: (data: unknown) => boolean, migrate?: (fromVersion: number, data: unknown) => unknown }} options
     * @returns {T}
     */
    read(key, { version, fallback, validate = () => true, migrate }) {
      let raw;
      try {
        raw = storage.getItem(key);
      } catch (error) {
        logger.warn(`Could not read "${key}"`, error);
        return fallback();
      }
      if (raw === null) return fallback();

      let envelope;
      try {
        envelope = JSON.parse(raw);
      } catch {
        reset(key, 'not valid JSON');
        return fallback();
      }
      if (typeof envelope !== 'object' || envelope === null || !Number.isInteger(envelope.version) || !('data' in envelope)) {
        reset(key, 'missing { version, data } envelope');
        return fallback();
      }

      let { data } = envelope;
      if (envelope.version !== version) {
        const migrated = migrate ? migrate(envelope.version, data) : undefined;
        if (migrated === undefined) {
          reset(key, `schema version ${envelope.version} has no migration to ${version}`);
          return fallback();
        }
        data = migrated;
      }
      if (!validate(data)) {
        reset(key, 'data has an unexpected shape');
        return fallback();
      }
      return data;
    },

    /**
     * @param {string} key
     * @param {unknown} data
     * @param {number} version
     * @throws {StorageError} When the browser has no space left or storage is unavailable.
     */
    write(key, data, version) {
      try {
        storage.setItem(key, JSON.stringify({ version, data }));
      } catch (error) {
        if (isQuotaError(error)) {
          throw new StorageError('quota', 'No hay espacio para guardar. Elimina configuraciones antiguas.', error);
        }
        throw new StorageError('unavailable', 'No pudimos guardar tus datos en este navegador.', error);
      }
    },

    /** @param {string} key */
    remove(key) {
      try {
        storage.removeItem(key);
      } catch {
        // Removing a missing or blocked key is not an error for the caller.
      }
    },
  };
}
