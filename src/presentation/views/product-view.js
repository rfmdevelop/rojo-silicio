import { render, delegate, announce } from '../lib/dom.js';
import { clampQuantity } from '../../domain/stock.js';
import { quantityInput } from '../components/quantity-input.js';
import { syncWishButtons } from '../components/wish-button.js';
import { productPage, TABS } from './product-markup.js';
import { createNotFoundView } from './not-found-view.js';

/**
 * Product detail view (RF-14..RF-16). The quantity is limited by the effective stock.
 * @param {{ getProductDetail: ReturnType<typeof import('../../application/catalog/get-product-detail.js').makeGetProductDetail>, onAddToCart: (productId: string, quantity: number) => void, onToggleWish: (productId: string, name: string, options?: { undo?: () => void }) => Set<string>, wishedIds: () => Set<string> }} deps
 * @returns {import('../router.js').View}
 */
export function createProductView({ getProductDetail, onAddToCart, onToggleWish, wishedIds }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  let delegateView = null;

  return {
    async render(ctx) {
      const detail = await getProductDetail(ctx.params.id);
      if (!detail) {
        // An unknown product is a "No encontrada" page, not a blank screen.
        ctx.setTitle('No encontrada');
        delegateView = createNotFoundView();
        return delegateView.render(ctx);
      }

      const { item, tags } = detail;
      const root = ctx.container;
      const max = item.effectiveStock;
      let qty = clampQuantity(1, max);
      let tab = TABS[0][0];
      ctx.setTitle(item.name);
      render(root, productPage({ item, tags, qty, tab, wished: wishedIds().has(item.id) }));

      const input = () => /** @type {HTMLInputElement | null} */ (root.querySelector('[data-qty-input]'));

      function setQuantity(value) {
        qty = clampQuantity(value, max);
        const slot = root.querySelector('[data-quantity]');
        if (!slot) return;
        const hadFocus = slot.contains(document.activeElement);
        const focusedInput = document.activeElement === input();
        slot.outerHTML = String(quantityInput({ value: qty, max }));
        if (hadFocus) (focusedInput ? input() : root.querySelector(`[data-qty="${qty >= max ? 'dec' : 'inc'}"]`))?.focus();
        if (qty >= max) announce('Máximo disponible');
      }

      function selectTab(id, { focus = false } = {}) {
        tab = id;
        for (const button of root.querySelectorAll('[data-tab]')) {
          const selected = button.getAttribute('data-tab') === id;
          button.setAttribute('aria-selected', String(selected));
          button.setAttribute('tabindex', selected ? '0' : '-1');
          if (selected && focus) /** @type {HTMLElement} */ (button).focus();
        }
        for (const [panelId] of TABS) /** @type {HTMLElement} */ (root.querySelector(`#panel-${panelId}`)).hidden = panelId !== id;
      }

      cleanups.push(delegate(root, 'click', '[data-qty]', (_, el) => setQuantity(qty + (el.getAttribute('data-qty') === 'inc' ? 1 : -1))));
      cleanups.push(delegate(root, 'change', '[data-qty-input]', (_, el) => setQuantity(/** @type {HTMLInputElement} */ (el).value)));
      cleanups.push(delegate(root, 'click', '[data-add]', () => onAddToCart(item.id, qty)));
      cleanups.push(delegate(root, 'click', '[data-wish]', () => syncWishButtons(root, onToggleWish(item.id, item.name, { undo: () => syncWishButtons(root, wishedIds()) }))));
      cleanups.push(delegate(root, 'click', '[data-tab]', (_, el) => selectTab(el.getAttribute('data-tab'))));
      // Arrow keys, Home and End move between tabs (ARIA tabs pattern).
      cleanups.push(delegate(root, 'keydown', '[data-tab]', (event) => {
        const ids = TABS.map(([id]) => id);
        const index = ids.indexOf(tab);
        const key = /** @type {KeyboardEvent} */ (event).key;
        const next = { ArrowRight: (index + 1) % ids.length, ArrowLeft: (index - 1 + ids.length) % ids.length, Home: 0, End: ids.length - 1 }[key];
        if (next === undefined) return;
        event.preventDefault();
        selectTab(ids[next], { focus: true });
      }));
      return undefined;
    },

    destroy() {
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
      delegateView?.destroy?.();
    },
  };
}
