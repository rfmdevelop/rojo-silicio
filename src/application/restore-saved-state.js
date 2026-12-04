/**
 * Reads every stored key once at start-up so corrupt or outdated data is detected and reset
 * right away (RNF-05), not later in the middle of a purchase.
 * @param {{ repos: { cart: import('./ports.js').CartRepository, builds: import('./ports.js').BuildRepository, quotes: import('./ports.js').QuoteRepository, orders: import('./ports.js').OrderRepository, soldStock: import('./ports.js').SoldStockRepository, preferences: import('./ports.js').PreferencesRepository } }} deps
 */
export function makeRestoreSavedState({ repos }) {
  return function restoreSavedState() {
    repos.cart.load();
    repos.builds.list();
    repos.quotes.list();
    repos.orders.list();
    repos.soldStock.load();
    repos.preferences.loadWishlist();
    repos.preferences.loadTheme();
  };
}
