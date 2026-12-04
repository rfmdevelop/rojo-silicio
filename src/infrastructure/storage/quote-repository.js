import { STORAGE_KEYS } from '../../shared/storage-keys.js';
import { makeKeyAccess, isObject, lastSequenceOf } from './make-repository.js';

const isValidQuote = (q) => isObject(q) && typeof q.quoteNumber === 'string' && Array.isArray(q.items);

/**
 * Generated quotes, stored with a price snapshot (RF-26).
 * @param {ReturnType<typeof import('./versioned-storage.js').createVersionedStorage>} storage
 */
export function createQuoteRepository(storage) {
  const access = makeKeyAccess(storage, STORAGE_KEYS.quotes, {
    fallback: () => [],
    validate: (data) => Array.isArray(data) && data.every(isValidQuote),
  });

  return {
    list: () => access.load(),
    get: (quoteNumber) => access.load().find((quote) => quote.quoteNumber === quoteNumber) ?? null,
    save: (quote) => access.save([...access.load(), quote]),
    /** @param {string} dateKey `AAAAMMDD` */
    lastSequence: (dateKey) => lastSequenceOf(access.load().map((q) => q.quoteNumber), dateKey),
  };
}
