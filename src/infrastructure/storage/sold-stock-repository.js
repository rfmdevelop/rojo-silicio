import { STORAGE_KEYS } from '../../shared/storage-keys.js';
import { makeKeyAccess, isObject } from './make-repository.js';

const isValidStock = (data) => isObject(data) && Object.values(data).every((n) => Number.isInteger(n) && n >= 0);

/**
 * Units sold per product; effective stock is the catalog stock minus these (§4.4).
 * @param {ReturnType<typeof import('./versioned-storage.js').createVersionedStorage>} storage
 */
export function createSoldStockRepository(storage) {
  const access = makeKeyAccess(storage, STORAGE_KEYS.stock, { fallback: () => ({}), validate: isValidStock });

  return {
    load: () => access.load(),
    /** @param {{ productId: string, qty: number }[]} items Bundles must already be expanded into products. */
    add(items) {
      const sold = { ...access.load() };
      for (const { productId, qty } of items) sold[productId] = (sold[productId] ?? 0) + qty;
      access.save(sold);
    },
  };
}
