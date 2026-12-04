/** LocalStorage keys (REQUERIMIENTOS §8). Each one stores a `{ version, data }` envelope. */
export const STORAGE_KEYS = Object.freeze({
  cart: 'cart',
  builds: 'builds',
  quotes: 'quotes',
  orders: 'orders',
  stock: 'stock',
  wishlist: 'wishlist',
  theme: 'theme',
});

/** Current schema version of every key. Bump it and add a `migrate` function when a shape changes. */
export const STORAGE_VERSION = 1;
