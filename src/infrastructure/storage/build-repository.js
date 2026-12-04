import { STORAGE_KEYS } from '../../shared/storage-keys.js';
import { makeKeyAccess, isObject } from './make-repository.js';

const isValidBuild = (b) => isObject(b) && typeof b.id === 'string' && typeof b.name === 'string' && isObject(b.components);

/**
 * Saved configurations (RF-24). Prices are never stored: they are recomputed from the catalog.
 * @param {ReturnType<typeof import('./versioned-storage.js').createVersionedStorage>} storage
 */
export function createBuildRepository(storage) {
  const access = makeKeyAccess(storage, STORAGE_KEYS.builds, {
    fallback: () => [],
    validate: (data) => Array.isArray(data) && data.every(isValidBuild),
  });

  return {
    list: () => access.load(),
    get: (id) => access.load().find((build) => build.id === id) ?? null,
    /** Inserts the build, or replaces the one with the same id. */
    save(build) {
      const builds = access.load();
      const index = builds.findIndex((b) => b.id === build.id);
      access.save(index === -1 ? [...builds, build] : builds.map((b, i) => (i === index ? build : b)));
    },
    remove: (id) => access.save(access.load().filter((build) => build.id !== id)),
  };
}
