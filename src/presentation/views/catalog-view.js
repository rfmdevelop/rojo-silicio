import { render, delegate, announce } from '../lib/dom.js';
import { parseCatalogQuery, toCatalogHref, hasActiveFilters, PAGE_SIZE } from '../catalog-url.js';
import { filterPanel } from '../components/filter-panel.js';
import { syncPriceRange } from '../components/price-range.js';
import { syncWishButtons } from '../components/wish-button.js';
import { catalogShell, countText, activeChips, resultsList, noResults } from './catalog-markup.js';

const DESKTOP = '(min-width: 641px)';

/**
 * Catalog view (RF-01..RF-13). Filters live in the URL and change in place: the view updates the URL
 * with `router.setUrl` and re-renders only the parts that changed, so typing and dragging keep focus.
 * @param {{ searchProducts: ReturnType<typeof import('../../application/catalog/search-products.js').makeSearchProducts>, onAddToCart: (productId: string) => void, onToggleWish: (productId: string, name: string, options?: { undo?: () => void }) => Set<string>, wishedIds: () => Set<string>, searchBox: { setValue(v: string): void, onInput(cb: (v: string) => void): () => void } }} deps
 * @returns {import('../router.js').View}
 */
export function createCatalogView({ searchProducts, onAddToCart, onToggleWish, wishedIds, searchBox }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  let destroyed = false;
  let token = 0;
  /** @type {import('../catalog-url.js').CatalogState} */
  let state;
  let result;
  /** @type {import('../router.js').RouteContext} */
  let ctx;
  /** @type {HTMLElement} */
  let root;

  const q = (selector) => /** @type {HTMLElement} */ (root.querySelector(selector));
  const dialog = () => /** @type {HTMLDialogElement} */ (q('#filter-panel'));
  const filterCount = () =>
    (state.q ? 1 : 0) + (state.cat ? 1 : 0) + state.brands.length + (state.minBs != null || state.maxBs != null ? 1 : 0) + (state.onlyAvailable ? 1 : 0);

  async function search() {
    return searchProducts({
      query: state.q, category: state.cat, brands: state.brands,
      minBs: state.minBs, maxBs: state.maxBs, onlyAvailable: state.onlyAvailable, sort: state.sort,
    });
  }

  function renderResults() {
    const shown = Math.min(state.limit, result.matched);
    q('[data-count]').textContent = countText(shown, result.matched);
    render(q('[data-chips]'), activeChips(state, result.categories));
    render(q('[data-results]'), result.matched === 0
      ? noResults(result.categories)
      : resultsList({ items: result.items, shown: state.limit, tags: result.tags, view: state.view, wished: wishedIds() }));
    for (const button of root.querySelectorAll('[data-view]')) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-view') === (state.view === 'list' ? 'list' : 'grid')));
    }
    const sort = /** @type {HTMLSelectElement} */ (q('#catalog-sort'));
    if (sort.value !== state.sort) sort.value = state.sort;
    const filtersButton = q('[data-action="open-filters"]');
    const count = filterCount();
    filtersButton.lastChild.textContent = count > 0 ? ` Filtros (${count})` : ' Filtros';
    announce(countText(shown, result.matched));
  }

  /** Re-renders the filter panel without losing the focused control or the brand search text. */
  function renderPanel() {
    const panel = dialog();
    const active = document.activeElement;
    const focusKey = active && panel.contains(active)
      ? { filter: active.getAttribute('data-filter'), value: /** @type {HTMLInputElement} */ (active).value }
      : null;
    const brandSearch = /** @type {HTMLInputElement | null} */ (panel.querySelector('[data-brand-search]'))?.value ?? '';

    render(panel, filterPanel({ state, result, hasFilters: hasActiveFilters(state) }));
    syncPriceRange(panel);
    if (brandSearch) {
      /** @type {HTMLInputElement} */ (panel.querySelector('[data-brand-search]')).value = brandSearch;
      filterBrands(brandSearch);
    }
    if (focusKey?.filter) {
      /** @type {HTMLElement | null} */ (panel.querySelector(`[data-filter="${focusKey.filter}"][value="${CSS.escape(focusKey.value)}"]`) ?? panel.querySelector(`[data-filter="${focusKey.filter}"]`))?.focus();
    }
  }

  function filterBrands(text) {
    const needle = text.trim().toLowerCase();
    let visible = 0;
    for (const option of dialog().querySelectorAll('[data-brand-name]')) {
      const match = option.getAttribute('data-brand-name').includes(needle);
      /** @type {HTMLElement} */ (option).hidden = !match;
      if (match) visible += 1;
    }
    /** @type {HTMLElement} */ (dialog().querySelector('[data-brand-empty]')).hidden = visible > 0;
  }

  /** Applies the new state: updates the URL, searches again and re-renders. */
  async function commit({ replace = false, panel = true } = {}) {
    ctx.router.setUrl(toCatalogHref(state), { replace });
    const current = (token += 1);
    const next = await search();
    if (destroyed || current !== token) return;
    result = next;
    renderResults();
    if (panel) renderPanel();
  }

  const resetFilters = () => ({ ...state, q: '', cat: null, brands: [], minBs: null, maxBs: null, onlyAvailable: false, limit: PAGE_SIZE });

  function setPrice(side, value) {
    state = { ...state, [side === 'min' ? 'minBs' : 'maxBs']: value, limit: PAGE_SIZE };
  }

  function onFilterChange(target) {
    const kind = target.getAttribute('data-filter');
    if (kind === 'cat') state = { ...state, cat: target.value || null, limit: PAGE_SIZE };
    if (kind === 'disp') state = { ...state, onlyAvailable: target.checked, limit: PAGE_SIZE };
    if (kind === 'brand') {
      const brands = target.checked ? [...state.brands, target.value] : state.brands.filter((b) => b !== target.value);
      state = { ...state, brands, limit: PAGE_SIZE };
    }
    return commit();
  }

  function onPriceSlider(target) {
    const group = target.closest('[data-price-range]');
    const [lowInput, highInput] = ['min', 'max'].map((side) => /** @type {HTMLInputElement} */ (group.querySelector(`[data-price="${side}"]`)));
    const side = target.getAttribute('data-price');
    // A thumb cannot pass the other one.
    if (+lowInput.value > +highInput.value) (side === 'min' ? lowInput : highInput).value = (side === 'min' ? highInput : lowInput).value;
    const bounds = { min: Number(group.getAttribute('data-bounds-min')), max: Number(group.getAttribute('data-bounds-max')) };
    setPrice('min', +lowInput.value <= bounds.min ? null : +lowInput.value);
    setPrice('max', +highInput.value >= bounds.max ? null : +highInput.value);
    /** @type {HTMLInputElement} */ (group.querySelector('[data-price-field="min"]')).value = state.minBs ?? '';
    /** @type {HTMLInputElement} */ (group.querySelector('[data-price-field="max"]')).value = state.maxBs ?? '';
    syncPriceRange(dialog());
    return commit({ replace: true, panel: false });
  }

  function onPriceField(target) {
    const group = target.closest('[data-price-range]');
    const read = (side) => {
      const raw = /** @type {HTMLInputElement} */ (group.querySelector(`[data-price-field="${side}"]`)).value;
      return raw === '' || !(Number(raw) >= 0) ? null : Math.round(Number(raw));
    };
    const [low, high] = [read('min'), read('max')];
    const error = /** @type {HTMLElement} */ (group.querySelector('#price-error'));
    error.hidden = !(low != null && high != null && low > high);
    if (!error.hidden) return undefined;
    setPrice('min', low);
    setPrice('max', high);
    return commit({ replace: true });
  }

  function removeFilter(key) {
    if (key === 'q') { state = { ...state, q: '' }; searchBox.setValue(''); }
    else if (key === 'cat') state = { ...state, cat: null };
    else if (key === 'price') state = { ...state, minBs: null, maxBs: null };
    else if (key === 'disp') state = { ...state, onlyAvailable: false };
    else if (key.startsWith('brand:')) state = { ...state, brands: state.brands.filter((b) => b !== key.slice(6)) };
    state = { ...state, limit: PAGE_SIZE };
    return commit();
  }

  function syncPanelMode() {
    const panel = dialog();
    if (window.matchMedia(DESKTOP).matches) {
      if (panel.open) panel.close();
      panel.show();
      // Opening a dialog moves focus into it; the side panel must not take focus from the page.
      if (panel.contains(document.activeElement)) /** @type {HTMLElement} */ (document.activeElement).blur();
    } else if (panel.open) {
      panel.close();
    }
  }

  function bind() {
    const mql = window.matchMedia(DESKTOP);
    mql.addEventListener('change', syncPanelMode);
    cleanups.push(() => mql.removeEventListener('change', syncPanelMode));

    cleanups.push(searchBox.onInput((value) => {
      state = { ...state, q: value.trim(), limit: PAGE_SIZE };
      return commit({ replace: true });
    }));

    cleanups.push(delegate(root, 'change', '[data-filter]', (_, el) => onFilterChange(el)));
    cleanups.push(delegate(root, 'change', '[data-sort]', (_, el) => {
      state = { ...state, sort: /** @type {HTMLSelectElement} */ (el).value, limit: PAGE_SIZE };
      return commit({ panel: false });
    }));
    cleanups.push(delegate(root, 'input', '[data-price]', (_, el) => onPriceSlider(el)));
    cleanups.push(delegate(root, 'change', '[data-price]', () => renderPanel()));
    cleanups.push(delegate(root, 'change', '[data-price-field]', (_, el) => onPriceField(el)));
    cleanups.push(delegate(root, 'input', '[data-brand-search]', (_, el) => filterBrands(/** @type {HTMLInputElement} */ (el).value)));

    cleanups.push(delegate(root, 'click', '[data-view]', (_, el) => {
      state = { ...state, view: el.getAttribute('data-view') === 'list' ? 'list' : 'grid' };
      return commit({ panel: false });
    }));
    cleanups.push(delegate(root, 'click', '[data-remove]', (_, el) => removeFilter(el.getAttribute('data-remove'))));
    cleanups.push(delegate(root, 'click', '[data-set-cat]', (_, el) => {
      // A suggestion starts a fresh browse of that category, without the filters that found nothing.
      state = { ...resetFilters(), cat: el.getAttribute('data-set-cat') };
      searchBox.setValue('');
      return commit();
    }));
    cleanups.push(delegate(root, 'click', '[data-action="clear"]', () => {
      state = resetFilters();
      searchBox.setValue('');
      return commit();
    }));
    cleanups.push(delegate(root, 'click', '[data-action="open-filters"]', () => dialog().showModal()));
    cleanups.push(delegate(root, 'click', '[data-action="close-filters"]', () => {
      if (!window.matchMedia(DESKTOP).matches) dialog().close();
    }));
    cleanups.push(delegate(root, 'click', '[data-more]', async () => {
      const firstNew = state.limit;
      state = { ...state, limit: state.limit + PAGE_SIZE };
      ctx.router.setUrl(toCatalogHref(state), { replace: true });
      renderResults();
      /** @type {HTMLElement | null} */ (root.querySelectorAll('.product-card')[firstNew]?.querySelector('a[href]:not([tabindex])'))?.focus();
    }));
    cleanups.push(delegate(root, 'click', '[data-add]', (_, el) => onAddToCart(el.getAttribute('data-add'))));
    cleanups.push(delegate(root, 'click', '[data-wish]', (_, el) => {
      const id = el.getAttribute('data-wish');
      syncWishButtons(root, onToggleWish(id, result.items.find((item) => item.id === id)?.name ?? '', { undo: () => syncWishButtons(root, wishedIds()) }));
    }));
  }

  return {
    async render(context) {
      ctx = context;
      root = context.container;
      state = parseCatalogQuery(context.query);
      render(root, catalogShell({ state, filterCount: 0 }));
      searchBox.setValue(state.q);

      const current = (token += 1);
      result = await search();
      if (destroyed || current !== token) return;
      // The URL may name a category that does not exist: the use case ignored it, so mirror that.
      if (state.cat && result.category !== state.cat) state = { ...state, cat: null };
      renderResults();
      renderPanel();
      syncPanelMode();
      bind();
    },

    destroy() {
      destroyed = true;
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
      if (root && dialog()?.open) dialog().close();
    },
  };
}
