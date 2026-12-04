import { STORAGE_KEYS } from '../../shared/storage-keys.js';
import { makeKeyAccess } from './make-repository.js';

/**
 * Optional preferences: wishlist (RF-OP-02) and theme (RF-OP-03).
 * A missing theme means "follow the operating system".
 * @param {ReturnType<typeof import('./versioned-storage.js').createVersionedStorage>} storage
 */
export function createPreferencesRepository(storage) {
  const wishlist = makeKeyAccess(storage, STORAGE_KEYS.wishlist, {
    fallback: () => [],
    validate: (data) => Array.isArray(data) && data.every((id) => typeof id === 'string'),
  });
  const theme = makeKeyAccess(storage, STORAGE_KEYS.theme, {
    fallback: () => null,
    validate: (data) => data === 'light' || data === 'dark',
  });

  return {
    loadWishlist: () => wishlist.load(),
    saveWishlist: (ids) => wishlist.save(ids),
    loadTheme: () => theme.load(),
    saveTheme: (value) => theme.save(value),
  };
}
