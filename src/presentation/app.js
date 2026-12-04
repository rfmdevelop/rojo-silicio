import { qs, qsa, render, debounce } from './lib/dom.js';
import { icon } from './lib/icons.js';
import { html } from './lib/html.js';

/**
 * Binds the static shell of `index.html`: icons, active navigation link, cart counter and header search.
 * @param {{ store: ReturnType<typeof import('./store.js').createStore>, onSearch: (query: string) => void }} options
 */
export function createApp({ store, onSearch }) {
  const cartCount = /** @type {HTMLElement} */ (qs('#cart-count'));
  const wishCount = /** @type {HTMLElement} */ (qs('#wish-count'));
  const searchForm = /** @type {HTMLFormElement} */ (qs('#header-search'));
  const searchInput = /** @type {HTMLInputElement} */ (qs('#header-search-input'));

  for (const slot of qsa('[data-icon]')) {
    slot.innerHTML = String(icon(/** @type {any} */ (slot.getAttribute('data-icon'))));
  }

  /** @param {number} count @param {boolean} animate */
  function showCartCount(count, animate) {
    cartCount.textContent = String(count);
    cartCount.hidden = count === 0;
    cartCount.closest('a')?.setAttribute('aria-label', `Carrito, ${count} ${count === 1 ? 'artículo' : 'artículos'}`);
    if (animate && count > 0) {
      cartCount.classList.remove('is-popping');
      // Reading a layout property restarts the CSS animation.
      void cartCount.offsetWidth;
      cartCount.classList.add('is-popping');
    }
  }

  /** @param {number} count */
  function showWishCount(count) {
    wishCount.textContent = String(count);
    wishCount.hidden = count === 0;
    wishCount.closest('a')?.setAttribute('aria-label', `Lista de deseos, ${count} ${count === 1 ? 'producto' : 'productos'}`);
  }

  showCartCount(store.getState().cartCount, false);
  showWishCount(store.getState().wishCount ?? 0);
  store.subscribe((state, previous) => {
    if (state.cartCount !== previous.cartCount) showCartCount(state.cartCount, state.cartCount > previous.cartCount);
    if (state.wishCount !== previous.wishCount) showWishCount(state.wishCount ?? 0);
  });

  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    onSearch(searchInput.value.trim());
  });

  // Search-as-you-type with a 150 ms debounce (ARQUITECTURA §11). The catalog subscribes while it is shown.
  /** @type {Set<(value: string) => void>} */
  const inputListeners = new Set();
  const notifyInput = debounce(() => inputListeners.forEach((listener) => listener(searchInput.value)), 150);
  searchInput.addEventListener('input', notifyInput);
  // Esc clears the search (PROTOTIPADO §7.1).
  searchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || searchInput.value === '') return;
    searchInput.value = '';
    notifyInput.cancel();
    inputListeners.forEach((listener) => listener(''));
  });

  return {
    searchBox: {
      /** @param {string} value */
      setValue(value) {
        searchInput.value = value;
      },
      /**
       * @param {(value: string) => void} listener
       * @returns {() => void} Unsubscribe function.
       */
      onInput(listener) {
        inputListeners.add(listener);
        return () => inputListeners.delete(listener);
      },
    },
    /** Marks the navigation links of the active section with `aria-current="page"`. */
    setActiveNav(key) {
      for (const link of qsa('[data-nav]')) {
        if (link.getAttribute('data-nav') === key) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      }
    },
    /** Shows the loading skeleton, with the same footprint as the final layout (RUI-05). */
    showLoading(container) {
      container.setAttribute('aria-busy', 'true');
      render(
        container,
        html`<div class="skeleton-page"><div class="skeleton skeleton--title"></div><div class="skeleton skeleton--block"></div></div>`,
      );
    },
  };
}

