import { STORAGE_KEYS } from '../../shared/storage-keys.js';
import { makeKeyAccess, isObject, lastSequenceOf } from './make-repository.js';

const DELIVERY_FIELDS = ['fullName', 'phone', 'email', 'city', 'address'];

const isValidOrder = (o) => isObject(o) && typeof o.orderNumber === 'string' && Array.isArray(o.items);

/**
 * Keeps only the allowed fields so that no card data can ever reach LocalStorage (RF-39).
 * `payment` is reduced to its method; `delivery` to the five delivery fields.
 */
export function sanitizeOrder(order) {
  const delivery = Object.fromEntries(DELIVERY_FIELDS.filter((f) => f in (order.delivery ?? {})).map((f) => [f, order.delivery[f]]));
  return { ...order, delivery, payment: { method: order.payment?.method ?? null } };
}

/**
 * Order history. Orders are immutable snapshots (RF-42).
 * @param {ReturnType<typeof import('./versioned-storage.js').createVersionedStorage>} storage
 */
export function createOrderRepository(storage) {
  const access = makeKeyAccess(storage, STORAGE_KEYS.orders, {
    fallback: () => [],
    validate: (data) => Array.isArray(data) && data.every(isValidOrder),
  });

  return {
    list: () => access.load(),
    get: (orderNumber) => access.load().find((order) => order.orderNumber === orderNumber) ?? null,
    save: (order) => access.save([...access.load(), sanitizeOrder(order)]),
    /** Only to undo a failed purchase before it is confirmed. */
    remove: (orderNumber) => access.save(access.load().filter((order) => order.orderNumber !== orderNumber)),
    /** @param {string} dateKey `AAAAMMDD` */
    lastSequence: (dateKey) => lastSequenceOf(access.load().map((o) => o.orderNumber), dateKey),
  };
}
