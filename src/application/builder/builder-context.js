import { describeProduct } from '../../domain/catalog-query.js';
import { stepCategories, stepOfSlots, resolveComponents } from '../../domain/build.js';

/**
 * Loads what the configurator needs once per operation: catalog, rules, settings and sold stock.
 * @param {{ catalog: import('../ports.js').CatalogRepository, soldStock: import('../ports.js').SoldStockRepository }} deps
 */
export function makeBuilderContext({ catalog, soldStock }) {
  return async function loadBuilderContext() {
    const [products, categories, rules, settings] = await Promise.all([
      catalog.getProducts(),
      catalog.getCategories(),
      catalog.getCompatibilityRules(),
      catalog.getSettings(),
    ]);
    const sold = soldStock.load();
    const productsById = new Map(products.map((product) => [product.id, product]));
    const steps = stepCategories(categories);
    const categoryName = new Map(categories.map((c) => [c.id, c.name]));
    return {
      products,
      productsById,
      steps,
      stepOf: stepOfSlots(categories),
      rules,
      settings,
      sold,
      resolve: (build) => resolveComponents(build, productsById),
      /** Product with derived price and stock. */
      describe: (product) =>
        describeProduct(product, { sold, lowStockThreshold: settings.stock.lowStockThreshold, categoryName: categoryName.get(product.category) ?? '' }),
    };
  };
}
