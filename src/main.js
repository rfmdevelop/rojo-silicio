import { ROUTES, buildHref } from './shared/routes.js';
import { createStore } from './presentation/store.js';
import { createApp } from './presentation/app.js';
import { createRouter } from './presentation/router.js';
import { installImageFallback, announce } from './presentation/lib/dom.js';
import { toast } from './presentation/lib/notify.js';
import { renderErrorView } from './presentation/views/error-view.js';
import { createSystemClock } from './infrastructure/system-clock.js';
import { createJsonCatalogRepository } from './infrastructure/http/json-catalog-repository.js';
import { createVersionedStorage } from './infrastructure/storage/versioned-storage.js';
import { createCartRepository } from './infrastructure/storage/cart-repository.js';
import { createBuildRepository } from './infrastructure/storage/build-repository.js';
import { createQuoteRepository } from './infrastructure/storage/quote-repository.js';
import { createOrderRepository } from './infrastructure/storage/order-repository.js';
import { createSoldStockRepository } from './infrastructure/storage/sold-stock-repository.js';
import { createPreferencesRepository } from './infrastructure/storage/preferences-repository.js';
import { makeLoadCatalog } from './application/catalog/load-catalog.js';
import { makeRestoreSavedState } from './application/restore-saved-state.js';
import { makeGetProductDetail } from './application/catalog/get-product-detail.js';
import { makeSearchProducts } from './application/catalog/search-products.js';
import { makeGetCartCount } from './application/cart/get-cart-count.js';
import { makeCartContext } from './application/cart/cart-context.js';
import { makeAddProduct } from './application/cart/add-product.js';
import { makeChangeQuantity } from './application/cart/change-quantity.js';
import { makeRemoveLine, makeClearCart, makeRestoreLines } from './application/cart/remove-line.js';
import { makeAddBuild } from './application/cart/add-build.js';
import { makeGetCart } from './application/cart/get-cart.js';
import { makeGetCartSummary } from './application/cart/get-cart-summary.js';
import { makeApplyPromoCode, makeRemovePromoCode } from './application/cart/apply-promo-code.js';
import { toastError, toastInfo, toastUndo, toastWarning } from './presentation/components/toast.js';
import { createNotFoundView } from './presentation/views/not-found-view.js';
import { createCatalogView } from './presentation/views/catalog-view.js';
import { createProductView } from './presentation/views/product-view.js';
import { createConfiguratorView } from './presentation/views/configurator-view.js';
import { makeBuilderContext } from './application/builder/builder-context.js';
import { makeGetStepOptions } from './application/builder/get-step-options.js';
import { makeSelectComponent } from './application/builder/select-component.js';
import { makeGetBuildOverview } from './application/builder/get-build-overview.js';
import { makeSaveBuild } from './application/builds/save-build.js';
import { makeListBuilds } from './application/builds/list-builds.js';
import { makeOpenBuild } from './application/builds/open-build.js';
import { makeDeleteBuild, makeRestoreBuild } from './application/builds/delete-build.js';
import { makeCompareBuilds } from './application/builds/compare-builds.js';
import { makeGenerateQuote } from './application/quotes/generate-quote.js';
import { makeGetQuote } from './application/quotes/get-quote.js';
import { createQuoteHtmlExporter } from './infrastructure/export/quote-html-exporter.js';
import { isExpired, quoteToBuild } from './domain/quote.js';
import { quoteDocument } from './presentation/lib/quote-document.js';
import { makePlaceOrder } from './application/orders/place-order.js';
import { makeListOrders, makeGetOrder } from './application/orders/list-orders.js';
import { createThemeController } from './presentation/theme.js';
import { createBuilderDraft } from './presentation/builder-draft.js';
import { createCompareView } from './presentation/views/compare-view.js';
import { createQuoteView } from './presentation/views/quote-view.js';
import { createCartView } from './presentation/views/cart-view.js';
import { createCheckoutView } from './presentation/views/checkout-view.js';
import { createOrderConfirmationView } from './presentation/views/order-confirmation-view.js';
import { createOrdersView } from './presentation/views/orders-view.js';
import { createWishlistView } from './presentation/views/wishlist-view.js';
import { makeWishlist } from './application/wishlist/wishlist.js';
import { makePresets } from './application/builder/presets.js';

// Composition root: the only file that creates concrete instances and wires them together.

/** @type {import('./presentation/router.js').Route[]} */
const routes = [
  { path: ROUTES.home, name: 'home', redirect: ROUTES.catalog },
  { path: ROUTES.catalog, name: 'catalog', nav: 'catalog', title: 'Catálogo', load: () => createCatalogView({
      searchProducts,
      searchBox: app.searchBox,
      onAddToCart: (id) => addToCart(id, 1),
      onToggleWish: toggleWish,
      wishedIds: wishlist.ids,
    }),
  },
  { path: ROUTES.product, name: 'product', nav: 'catalog', title: 'Producto', load: () => createProductView({ getProductDetail, onAddToCart: addToCart, onToggleWish: toggleWish, wishedIds: wishlist.ids }) },
  { path: ROUTES.configurator, name: 'configurator', nav: 'configurator', title: 'Configurador', load: () => createConfiguratorView({ builder, draft: builderDraft, saved: savedBuilds, presets, onAction: onBuildAction }) },
  { path: ROUTES.configuratorBuild, name: 'configurator-build', nav: 'configurator', title: 'Configurador', load: () => createConfiguratorView({ builder, draft: builderDraft, saved: savedBuilds, presets, onAction: onBuildAction }) },
  { path: ROUTES.compare, name: 'compare', nav: 'compare', title: 'Comparar', load: () => createCompareView({ compare: compareBuilds, list: savedBuilds.list }) },
  { path: ROUTES.quote, name: 'quote', nav: 'configurator', title: 'Cotización', load: () => createQuoteView({ getQuote, exporter: quoteExporter, onAddToCart: (quote, { expired }) => {
      if (expired) toastInfo('La cotización venció: se agrega con los precios de hoy.');
      return addBuildToCart(quoteToBuild(quote), quote.buildName);
    } }) },
  { path: ROUTES.cart, name: 'cart', nav: 'cart', title: 'Carrito', load: () => createCartView({ cart }) },
  { path: ROUTES.checkout, name: 'checkout', nav: 'cart', title: 'Finalizar compra', load: () => createCheckoutView({ getSummary: getCartSummary, placeOrder: placeOrderAndRefresh }) },
  { path: ROUTES.order, name: 'order', nav: 'orders', title: 'Pedido confirmado', load: () => createOrderConfirmationView({ getOrder }) },
  { path: ROUTES.orders, name: 'orders', nav: 'orders', title: 'Mis pedidos', load: () => createOrdersView({ listOrders }) },
  { path: ROUTES.wishlist, name: 'wishlist', nav: 'wishlist', title: 'Lista de deseos', load: () => createWishlistView({ wishlist, onAddToCart: (id) => addToCart(id, 1), onToggleWish: toggleWish }) },
];

// Infrastructure adapters. Repositories for builds, quotes, orders, stock and preferences are wired
// into their use cases in the phases that introduce them.
const resetKeys = [];
const storage = createVersionedStorage({ onReset: (key) => resetKeys.push(key) });
const catalogRepo = createJsonCatalogRepository();
const cartRepo = createCartRepository(storage);
const adapters = {
  clock: createSystemClock(),
  catalog: catalogRepo,
  cart: cartRepo,
  builds: createBuildRepository(storage),
  quotes: createQuoteRepository(storage),
  orders: createOrderRepository(storage),
  soldStock: createSoldStockRepository(storage),
  preferences: createPreferencesRepository(storage),
};

const restoreSavedState = makeRestoreSavedState({
  repos: {
    cart: adapters.cart,
    builds: adapters.builds,
    quotes: adapters.quotes,
    orders: adapters.orders,
    soldStock: adapters.soldStock,
    preferences: adapters.preferences,
  },
});
const searchProducts = makeSearchProducts({ catalog: catalogRepo, soldStock: adapters.soldStock });
const getProductDetail = makeGetProductDetail({ catalog: catalogRepo, soldStock: adapters.soldStock });

const loadBuilderContext = makeBuilderContext({ catalog: catalogRepo, soldStock: adapters.soldStock });
const builder = {
  options: makeGetStepOptions({ loadContext: loadBuilderContext }),
  select: makeSelectComponent({ loadContext: loadBuilderContext }),
  overview: makeGetBuildOverview({ loadContext: loadBuilderContext }),
};
const builderDraft = createBuilderDraft();

// Saved configurations (RF-24, RF-25).
const buildDeps = { builds: adapters.builds, loadContext: loadBuilderContext };
const savedBuilds = {
  save: makeSaveBuild({ ...buildDeps, clock: adapters.clock }),
  list: makeListBuilds(buildDeps),
  open: makeOpenBuild(buildDeps),
  remove: makeDeleteBuild(buildDeps),
  restore: makeRestoreBuild(buildDeps),
};
const compareBuilds = makeCompareBuilds(buildDeps);

// Presets (RF-OP-01) and wishlist (RF-OP-02).
const presets = makePresets({ catalog: catalogRepo, loadContext: loadBuilderContext });
const wishlist = makeWishlist({ preferences: adapters.preferences, catalog: catalogRepo, soldStock: adapters.soldStock });

// Quotes (RF-26).
const quoteDeps = { quotes: adapters.quotes, clock: adapters.clock, loadContext: loadBuilderContext };
const generateQuote = makeGenerateQuote(quoteDeps);
const getQuote = makeGetQuote(quoteDeps);
const quoteExporter = createQuoteHtmlExporter({ render: (quote) => quoteDocument(quote, { expired: isExpired(quote, adapters.clock.now()) }) });

/** Actions of the configurator that leave the page. */
async function onBuildAction(action, build) {
  if (action === 'cart') {
    await addBuildToCart(build, builderDraft.name);
    return;
  }
  const result = await generateQuote({ build, buildId: builderDraft.id, buildName: builderDraft.name });
  if (!result.ok) {
    toastWarning(result.message);
    return;
  }
  announce(`Cotización ${result.quoteNumber} generada.`);
  router.navigate(buildHref(ROUTES.quote, { quoteNumber: result.quoteNumber }));
}

const loadCatalog = makeLoadCatalog({ catalog: catalogRepo });
const getCartCount = makeGetCartCount({ cartRepo });

const loadCartContext = makeCartContext({ catalog: catalogRepo, soldStock: adapters.soldStock });
const addProductToCart = makeAddProduct({ cartRepo, loadContext: loadCartContext });
const changeQuantity = makeChangeQuantity({ cartRepo, loadContext: loadCartContext });
const removeCartLine = makeRemoveLine({ cartRepo });
const clearCart = makeClearCart({ cartRepo });
const restoreLines = makeRestoreLines({ cartRepo });
const getCart = makeGetCart({ cartRepo, loadContext: loadCartContext });
const summaryDeps = { getCart, cartRepo, catalog: catalogRepo, clock: adapters.clock };
const getCartSummary = makeGetCartSummary(summaryDeps);
const applyPromoCode = makeApplyPromoCode(summaryDeps);
const removePromoCode = makeRemovePromoCode({ cartRepo });

// Orders (RF-41, RF-42).
const placeOrder = makePlaceOrder({ getCartSummary, cartRepo, orders: adapters.orders, soldStock: adapters.soldStock, catalog: catalogRepo, clock: adapters.clock });
const listOrders = makeListOrders({ orders: adapters.orders });
const getOrder = makeGetOrder({ orders: adapters.orders });
async function placeOrderAndRefresh(form) {
  const result = await placeOrder(form);
  refreshCartCount();
  return result;
}

const container = /** @type {HTMLElement} */ (document.getElementById('app'));
const store = createStore({ cartCount: 0, wishCount: 0 });
const refreshCartCount = () => store.setState({ cartCount: getCartCount() });
const refreshWishCount = () => store.setState({ wishCount: wishlist.ids().size });

/**
 * Saves or removes a favorite and says so. "Deshacer" brings a removed one back; `undo` lets the view redraw.
 * @param {string} productId @param {string} name @param {{ undo?: () => void }} [options]
 */
function toggleWish(productId, name, { undo } = {}) {
  const { saved, ids } = wishlist.toggle(productId);
  refreshWishCount();
  if (saved) {
    toast({ type: 'success', message: `Guardado en deseos: ${name}.`, actionLabel: 'Ver lista', onAction: () => router.navigate(buildHref(ROUTES.wishlist)) });
    announce(`${name} guardado en la lista de deseos.`);
  } else {
    toastUndo(`Quitado de deseos: ${name}.`, () => {
      wishlist.restore(productId);
      refreshWishCount();
      undo?.();
    });
  }
  return ids;
}

/** Cart operations for the views; every change refreshes the header counter. */
const cart = {
  summary: getCartSummary,
  applyPromo: applyPromoCode,
  removePromo: removePromoCode,
  changeQuantity: async (id, qty) => { await changeQuantity(id, qty); refreshCartCount(); },
  remove: (id) => { const result = removeCartLine(id); refreshCartCount(); return result; },
  clear: () => { const result = clearCart(); refreshCartCount(); return result; },
  restore: (lines) => { restoreLines(lines); refreshCartCount(); },
};

/** Adds a product from the catalog or the detail page and tells the user what happened (RF-28, RF-29). */
async function addToCart(productId, qty = 1) {
  const result = await addProductToCart(productId, qty);
  refreshCartCount();
  if (result.reason === 'unknown') {
    toastError('No encontramos ese producto.');
  } else if (result.reason === 'out') {
    toastWarning(`${result.name} está agotado.`);
  } else if (result.reason === 'limit' && result.added === 0) {
    toastWarning(`Ya tienes en el carrito todas las unidades disponibles de ${result.name}.`);
  } else {
    const note = result.reason === 'limit' ? ` Solo quedaban ${result.added} más.` : '';
    toast({ type: 'success', message: `Agregado: ${result.name}.${note}`, actionLabel: 'Ver carrito', onAction: () => router.navigate(buildHref(ROUTES.cart)) });
    announce(`${result.name} agregado al carrito. ${result.count} ${result.count === 1 ? 'artículo' : 'artículos'}.`);
  }
}

const addBuild = makeAddBuild({ cartRepo, clock: adapters.clock, loadContext: loadBuilderContext });

/** Adds a configuration to the cart as a bundle and tells the user what happened (RF-27..RF-29). */
async function addBuildToCart(build, name) {
  const result = await addBuild({ build, name });
  refreshCartCount();
  if (result.reason === 'blocked') {
    toastWarning(result.message);
  } else if (result.reason === 'out') {
    toastWarning(`${result.productName} está agotado: la configuración no se puede agregar.`);
  } else if (result.reason === 'limit') {
    toastWarning(`No quedan unidades suficientes de ${result.productName} para agregar otra configuración.`);
  } else {
    toast({ type: 'success', message: `Paquete agregado: ${result.name}.`, actionLabel: 'Ver carrito', onAction: () => router.navigate(buildHref(ROUTES.cart)) });
    announce(`Paquete ${result.name} agregado al carrito. ${result.count} ${result.count === 1 ? 'artículo' : 'artículos'}.`);
  }
}

createThemeController({
  preferences: adapters.preferences,
  root: document.documentElement,
  button: /** @type {HTMLElement} */ (document.getElementById('theme-toggle')),
  mediaQuery: window.matchMedia('(prefers-color-scheme: dark)'),
  announce,
});

const app = createApp({
  store,
  onSearch: (query) => {
    // On the catalog the results already follow the typing; elsewhere, go there with the search.
    if (router.getCurrentRoute() !== 'catalog') router.navigate(buildHref(ROUTES.catalog, {}, { q: query }));
  },
});

const router = createRouter({
  routes,
  notFound: { path: '*', name: 'not-found', title: 'No encontrada', load: createNotFoundView },
  container,
  onNavigate: (route) => app.setActiveNav(route.nav ?? ''),
  onError: () =>
    renderErrorView(container, {
      title: 'No pudimos mostrar esta página',
      onRetry: () => router.reload(),
    }),
});

// Unexpected errors: generic message for the user, technical detail only in the console.
let lastErrorToast = 0;
function reportUnexpected(error) {
  console.error('Unexpected error', error);
  if (Date.now() - lastErrorToast < 2000) return;
  lastErrorToast = Date.now();
  toastError('Algo salió mal. Intenta de nuevo.');
}
window.addEventListener('error', (event) => reportUnexpected(event.error ?? event.message));
window.addEventListener('unhandledrejection', (event) => reportUnexpected(event.reason));

let imageFallbackInstalled = false;

/** Start-up: load data, restore saved state, then render the current route (ARQUITECTURA §7.1). */
async function boot() {
  app.showLoading(container);
  /** @type {Awaited<ReturnType<typeof loadCatalog>>} */
  let catalogData;
  try {
    catalogData = await loadCatalog();
  } catch (error) {
    console.error('Catalog load failed', error);
    renderErrorView(container, {
      title: 'No pudimos cargar el catálogo',
      message: error?.name === 'DataLoadError' ? error.message : undefined,
      fileName: error?.fileName,
      onRetry: boot,
    });
    return;
  }

  if (!imageFallbackInstalled) {
    installImageFallback(catalogData.settings.fallbackImage);
    imageFallbackInstalled = true;
  }
  restoreSavedState();
  refreshCartCount();
  refreshWishCount();
  if (resetKeys.length > 0) toastInfo('Reiniciamos tus datos guardados');
  router.start();
}

boot();
