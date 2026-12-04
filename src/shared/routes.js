/** Route patterns, without the leading `#` (RT-07). `:name` segments are parameters. */
export const ROUTES = Object.freeze({
  home: '/',
  catalog: '/catalogo',
  product: '/producto/:id',
  configurator: '/configurador',
  configuratorBuild: '/configurador/:buildId',
  compare: '/comparar',
  quote: '/cotizacion/:quoteNumber',
  cart: '/carrito',
  checkout: '/checkout',
  order: '/pedido/:orderNumber',
  orders: '/pedidos',
  wishlist: '/deseos',
});

/**
 * Builds an href (with the leading `#`) from a pattern, parameters and query values.
 * Parameters and query values are URL-encoded; empty query values are omitted.
 * @param {string} pattern
 * @param {Record<string, string | number>} [params]
 * @param {Record<string, string | number | null | undefined>} [query]
 * @returns {string}
 */
export function buildHref(pattern, params = {}, query = {}) {
  const path = pattern.replace(/:([A-Za-z]+)/g, (_, name) => {
    if (params[name] === undefined) throw new Error(`Missing route parameter "${name}" for ${pattern}`);
    return encodeURIComponent(String(params[name]));
  });
  const search = Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
  return `#${path}${search ? `?${search}` : ''}`;
}
