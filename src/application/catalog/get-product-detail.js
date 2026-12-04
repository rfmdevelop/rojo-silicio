import { describeProduct } from '../../domain/catalog-query.js';

/**
 * Loads one product with its derived price and stock for the detail view (RF-14..RF-16).
 * Resolves to `null` when the id does not exist, so the view can show "No encontrada".
 * @param {{ catalog: import('../ports.js').CatalogRepository, soldStock: import('../ports.js').SoldStockRepository }} deps
 */
export function makeGetProductDetail({ catalog, soldStock }) {
  /** @param {string} id */
  return async function getProductDetail(id) {
    const [products, categories, settings] = await Promise.all([
      catalog.getProducts(),
      catalog.getCategories(),
      catalog.getSettings(),
    ]);
    const product = products.find((p) => p.id === id);
    if (!product) return null;
    const category = categories.find((c) => c.id === product.category);
    const item = describeProduct(product, {
      sold: soldStock.load(),
      lowStockThreshold: settings.stock.lowStockThreshold,
      categoryName: category.name,
    });
    return { item, tags: settings.tags };
  };
}
