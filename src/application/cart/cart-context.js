import { effectiveStock } from '../../domain/stock.js';

/**
 * Reads the catalog and sold stock once and exposes lookups by product id.
 * @param {{ catalog: import('../ports.js').CatalogRepository, soldStock: import('../ports.js').SoldStockRepository }} deps
 */
export function makeCartContext({ catalog, soldStock }) {
  return async function loadCartContext() {
    const [products, categories, settings] = await Promise.all([
      catalog.getProducts(),
      catalog.getCategories(),
      catalog.getSettings(),
    ]);
    const sold = soldStock.load();
    const byId = new Map(products.map((product) => [product.id, product]));
    return {
      categories,
      settings,
      sold,
      product: (id) => byId.get(id) ?? null,
      /** Effective stock, 0 for an id that is not in the catalog. */
      stockOf: (id) => (byId.has(id) ? effectiveStock(byId.get(id), sold) : 0),
    };
  };
}
