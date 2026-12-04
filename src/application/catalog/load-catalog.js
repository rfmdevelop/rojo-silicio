/**
 * Loads everything the shop needs at start-up (ARQUITECTURA §7.1).
 * Rejects with a `DataLoadError` that names the failing file (RT-08).
 * @param {{ catalog: import('../ports.js').CatalogRepository }} deps
 */
export function makeLoadCatalog({ catalog }) {
  return async function loadCatalog() {
    const [products, categories, compatibilityRules, promotions, settings, presets] = await Promise.all([
      catalog.getProducts(),
      catalog.getCategories(),
      catalog.getCompatibilityRules(),
      catalog.getPromotions(),
      catalog.getSettings(),
      catalog.getPresets(),
    ]);
    return { products, categories, compatibilityRules, promotions, settings, presets };
  };
}
