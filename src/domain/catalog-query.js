import { productPrices } from './pricing.js';
import { effectiveStock, stockStatus } from './stock.js';

/** Sort keys accepted by the catalog (RF-05). */
export const SORTS = Object.freeze(['recientes', 'precio-asc', 'precio-desc', 'nombre']);

/**
 * Lowercase text without accents, for accent-insensitive search.
 * @param {string} text
 */
export function normalizeText(text) {
  return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Adds the derived values the catalog needs to a product: prices in cents, effective stock and search text.
 * @param {any} product
 * @param {{ sold: Record<string, number>, lowStockThreshold: number, categoryName: string }} context
 */
export function describeProduct(product, { sold, lowStockThreshold, categoryName }) {
  const stock = effectiveStock(product, sold);
  const searchText = normalizeText(
    [product.name, product.brand, categoryName, ...Object.entries(product.specs).flat()].join(' '),
  );
  return {
    ...product,
    ...productPrices(product),
    categoryName,
    effectiveStock: stock,
    stockStatus: stockStatus(stock, lowStockThreshold),
    searchText,
  };
}

/**
 * @typedef {Object} CatalogFilters
 * @property {string} [query] Free text; every word must match (RF-08).
 * @property {string | null} [category]
 * @property {string[]} [brands] A product matches if its brand is any of these.
 * @property {number | null} [minCents] Applied to the final price.
 * @property {number | null} [maxCents]
 * @property {boolean} [onlyAvailable] Hide sold-out products (RF-11).
 */

/**
 * Applies the combinable filters of RF-08 to RF-12.
 * `ignore` skips one facet, which is how facet counts are computed.
 * @template {{ searchText: string, category: string, brand: string, finalPriceCents: number, effectiveStock: number }} T
 * @param {T[]} items
 * @param {CatalogFilters} filters
 * @param {'category' | 'brand'} [ignore]
 * @returns {T[]}
 */
export function applyFilters(items, filters, ignore) {
  const tokens = normalizeText(filters.query ?? '').split(/\s+/).filter(Boolean);
  const brands = filters.brands ?? [];
  return items.filter((item) => {
    if (tokens.some((token) => !item.searchText.includes(token))) return false;
    if (ignore !== 'category' && filters.category && item.category !== filters.category) return false;
    if (ignore !== 'brand' && brands.length > 0 && !brands.includes(item.brand)) return false;
    if (filters.minCents != null && item.finalPriceCents < filters.minCents) return false;
    if (filters.maxCents != null && item.finalPriceCents > filters.maxCents) return false;
    if (filters.onlyAvailable && item.effectiveStock <= 0) return false;
    return true;
  });
}

/**
 * Sorts without mutating the input (RF-05). Ties fall back to the name so the order is stable.
 * @template {{ name: string, createdAt: string, finalPriceCents: number }} T
 * @param {T[]} items
 * @param {string} sort One of `SORTS`; unknown values behave like `recientes`.
 * @returns {T[]}
 */
export function sortItems(items, sort) {
  const byName = (a, b) => a.name.localeCompare(b.name, 'es');
  const comparators = {
    'precio-asc': (a, b) => a.finalPriceCents - b.finalPriceCents || byName(a, b),
    'precio-desc': (a, b) => b.finalPriceCents - a.finalPriceCents || byName(a, b),
    nombre: byName,
  };
  const recientes = (a, b) => b.createdAt.localeCompare(a.createdAt) || byName(a, b);
  return [...items].sort(comparators[sort] ?? recientes);
}

/**
 * Product counts per category and per brand. Each facet ignores its own filter so the user
 * can see how many results another choice would give (RF-09, RF-11).
 * @param {any[]} items
 * @param {CatalogFilters} filters
 * @returns {{ categories: Record<string, number>, brands: Record<string, number> }}
 */
export function facetCounts(items, filters) {
  const count = (list, key) =>
    list.reduce((acc, item) => ({ ...acc, [item[key]]: (acc[item[key]] ?? 0) + 1 }), {});
  return {
    categories: count(applyFilters(items, filters, 'category'), 'category'),
    brands: count(applyFilters(items, filters, 'brand'), 'brand'),
  };
}

/**
 * Whole-Bs bounds of the final prices, for the price slider (RF-10).
 * @param {{ finalPriceCents: number }[]} items
 * @returns {{ minBs: number, maxBs: number }}
 */
export function priceBounds(items) {
  if (items.length === 0) return { minBs: 0, maxBs: 0 };
  const prices = items.map((item) => item.finalPriceCents);
  return { minBs: Math.floor(Math.min(...prices) / 100), maxBs: Math.ceil(Math.max(...prices) / 100) };
}
