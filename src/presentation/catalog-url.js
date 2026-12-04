import { SORTS } from '../domain/catalog-query.js';
import { ROUTES, buildHref } from '../shared/routes.js';

/** Products shown per "Cargar más" step (PROTOTIPADO §7.1). */
export const PAGE_SIZE = 12;

/** @typedef {{ q: string, cat: string | null, brands: string[], minBs: number | null, maxBs: number | null, onlyAvailable: boolean, sort: string, view: 'grid' | 'list', limit: number }} CatalogState */

/** @param {string | undefined} value */
function toBs(value) {
  if (value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.round(number) : null;
}

/**
 * Reads the catalog state from the URL query (`#/catalogo?cat=gpu&q=rtx&min=500`).
 * Invalid or unknown values fall back to the defaults.
 * @param {Record<string, string>} query
 * @returns {CatalogState}
 */
export function parseCatalogQuery(query) {
  const limit = Math.floor(Number(query.n));
  return {
    q: (query.q ?? '').trim(),
    cat: query.cat || null,
    brands: query.marca ? query.marca.split(',').filter(Boolean) : [],
    minBs: toBs(query.min),
    maxBs: toBs(query.max),
    onlyAvailable: query.disp === '1',
    sort: SORTS.includes(query.orden) ? query.orden : 'recientes',
    view: query.vista === 'lista' ? 'list' : 'grid',
    limit: Number.isFinite(limit) && limit >= PAGE_SIZE ? limit : PAGE_SIZE,
  };
}

/**
 * Builds the catalog href for a state, leaving out every default value so URLs stay short.
 * @param {Partial<CatalogState>} state
 * @returns {string}
 */
export function toCatalogHref(state) {
  const s = { ...parseCatalogQuery({}), ...state };
  return buildHref(ROUTES.catalog, {}, {
    cat: s.cat,
    q: s.q,
    min: s.minBs,
    max: s.maxBs,
    marca: s.brands.join(','),
    disp: s.onlyAvailable ? '1' : null,
    orden: s.sort === 'recientes' ? null : s.sort,
    vista: s.view === 'list' ? 'lista' : null,
    n: s.limit > PAGE_SIZE ? s.limit : null,
  });
}

/** True when any filter (not sorting, view or paging) is active. */
export function hasActiveFilters(state) {
  return Boolean(state.q || state.cat || state.brands.length || state.minBs != null || state.maxBs != null || state.onlyAvailable);
}
