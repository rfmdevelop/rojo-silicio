import { applyFilters, describeProduct, facetCounts, priceBounds, sortItems } from '../../domain/catalog-query.js';
import { toCents } from '../../domain/money.js';

/**
 * Searches, filters and sorts the catalog (RF-05, RF-08..RF-13).
 * @param {{ catalog: import('../ports.js').CatalogRepository, soldStock: import('../ports.js').SoldStockRepository }} deps
 */
export function makeSearchProducts({ catalog, soldStock }) {
  /**
   * @param {{ query?: string, category?: string | null, brands?: string[], minBs?: number | null, maxBs?: number | null, onlyAvailable?: boolean, sort?: string }} params
   */
  return async function searchProducts(params = {}) {
    const [products, categories, settings] = await Promise.all([
      catalog.getProducts(),
      catalog.getCategories(),
      catalog.getSettings(),
    ]);
    const sold = soldStock.load();
    const categoryNames = Object.fromEntries(categories.map((c) => [c.id, c.name]));
    const all = products.map((product) =>
      describeProduct(product, {
        sold,
        lowStockThreshold: settings.stock.lowStockThreshold,
        categoryName: categoryNames[product.category],
      }),
    );

    // An unknown category in the URL is ignored instead of showing an empty catalog.
    const category = params.category && categoryNames[params.category] ? params.category : null;
    const filters = {
      query: params.query ?? '',
      category,
      brands: params.brands ?? [],
      minCents: params.minBs == null ? null : toCents(params.minBs),
      maxCents: params.maxBs == null ? null : toCents(params.maxBs),
      onlyAvailable: Boolean(params.onlyAvailable),
    };

    const items = sortItems(applyFilters(all, filters), params.sort ?? 'recientes');
    const facets = facetCounts(all, filters);

    const orderedCategories = [...categories].sort((a, b) => (a.step ?? 99) - (b.step ?? 99));
    return {
      items,
      matched: items.length,
      total: all.length,
      category,
      // `count` respects the other filters; `total` is the size of the category in the whole catalog.
      categories: orderedCategories.map((c) => ({
        id: c.id,
        name: c.name,
        count: facets.categories[c.id] ?? 0,
        total: all.filter((p) => p.category === c.id).length,
      })),
      brands: [...new Set(all.map((p) => p.brand))]
        .sort((a, b) => a.localeCompare(b, 'es'))
        .map((name) => ({ name, count: facets.brands[name] ?? 0 })),
      bounds: priceBounds(all),
      tags: settings.tags,
    };
  };
}
