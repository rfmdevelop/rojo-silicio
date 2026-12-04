import { describeProduct } from '../../domain/catalog-query.js';

/**
 * Wishlist (RF-OP-02): product ids kept in preferences. Ids that no longer exist in the catalog are dropped
 * when the list is read.
 * @param {{ preferences: import('../ports.js').PreferencesRepository, catalog: import('../ports.js').CatalogRepository, soldStock: import('../ports.js').SoldStockRepository }} deps
 */
export function makeWishlist({ preferences, catalog, soldStock }) {
  /** @returns {Set<string>} */
  const ids = () => new Set(preferences.loadWishlist());

  /**
   * Adds the product, or removes it when it is already there.
   * @param {string} productId
   * @returns {{ saved: boolean, ids: Set<string> }}
   */
  function toggle(productId) {
    const current = preferences.loadWishlist();
    const saved = !current.includes(productId);
    const next = saved ? [...current, productId] : current.filter((id) => id !== productId);
    preferences.saveWishlist(next);
    return { saved, ids: new Set(next) };
  }

  /** @param {string} productId */
  function restore(productId) {
    const current = preferences.loadWishlist();
    if (!current.includes(productId)) preferences.saveWishlist([...current, productId]);
  }

  /** Saved products, most recently added first, described with price and stock like the catalog cards. */
  async function list() {
    const [products, categories, settings] = await Promise.all([catalog.getProducts(), catalog.getCategories(), catalog.getSettings()]);
    const sold = soldStock.load();
    const byId = new Map(products.map((product) => [product.id, product]));
    const categoryNames = Object.fromEntries(categories.map((c) => [c.id, c.name]));
    const saved = preferences.loadWishlist();
    const known = saved.filter((id) => byId.has(id));
    if (known.length !== saved.length) preferences.saveWishlist(known);
    const items = known.reverse().map((id) => {
      const product = byId.get(id);
      return describeProduct(product, { sold, lowStockThreshold: settings.stock.lowStockThreshold, categoryName: categoryNames[product.category] });
    });
    return { items, tags: settings.tags };
  }

  return { ids, toggle, restore, list };
}
