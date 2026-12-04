import { STORAGE_KEYS } from '../../shared/storage-keys.js';
import { makeKeyAccess, isObject, isPositiveInt } from './make-repository.js';

const emptyCart = () => ({ lines: [], promoCode: null });

function isValidLine(line) {
  if (!isObject(line) || !isPositiveInt(line.qty)) return false;
  if (line.type === 'product') return typeof line.refId === 'string' && line.refId !== '';
  if (line.type === 'build') {
    return typeof line.lineId === 'string' && typeof line.name === 'string' && isObject(line.components);
  }
  return false;
}

const isValidCart = (data) =>
  isObject(data) && Array.isArray(data.lines) && data.lines.every(isValidLine) &&
  (data.promoCode === null || typeof data.promoCode === 'string');

/**
 * Cart persistence: ids and quantities only, never prices (RF-33).
 * @param {ReturnType<typeof import('./versioned-storage.js').createVersionedStorage>} storage
 */
export function createCartRepository(storage) {
  return makeKeyAccess(storage, STORAGE_KEYS.cart, { fallback: emptyCart, validate: isValidCart });
}
