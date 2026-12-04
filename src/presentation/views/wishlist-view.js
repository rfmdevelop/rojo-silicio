import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { render, delegate, announce } from '../lib/dom.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { productCard } from '../components/product-card.js';

function page({ items, tags }) {
  return html`
    <header class="view-header">
      <h1>Lista de deseos</h1>
      <p>${items.length === 0 ? 'Los productos que marques con el corazón aparecen aquí.' : `${items.length} ${items.length === 1 ? 'producto guardado' : 'productos guardados'}.`}</p>
    </header>
    ${items.length === 0
      ? html`<section class="state-panel">
          <span class="state-panel__icon">${icon('heart', 'icon icon--lg')}</span>
          <h2>Aún no guardaste productos</h2>
          <p>Pulsa el corazón de una tarjeta para guardarla y encontrarla después.</p>
          <a class="btn btn--primary" href="${buildHref(ROUTES.catalog)}">Ir al catálogo</a>
        </section>`
      : html`<div class="product-grid">${items.map((item) => productCard(item, { tags, wished: true }))}</div>`}`;
}

/**
 * Wishlist view (RF-OP-02, RUI-02). Removing a heart takes the card out of the list and offers "Deshacer".
 * @param {{ wishlist: ReturnType<typeof import('../../application/wishlist/wishlist.js').makeWishlist>, onAddToCart: (productId: string) => void, onToggleWish: (productId: string, name: string, options?: { undo?: () => void }) => Set<string> }} deps
 * @returns {import('../router.js').View}
 */
export function createWishlistView({ wishlist, onAddToCart, onToggleWish }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  let destroyed = false;

  return {
    async render({ container: root }) {
      async function draw() {
        const data = await wishlist.list();
        if (destroyed) return;
        render(root, page(data));
      }
      await draw();
      cleanups.push(delegate(root, 'click', '[data-add]', (_, el) => onAddToCart(el.getAttribute('data-add'))));
      cleanups.push(delegate(root, 'click', '[data-wish]', async (_, el) => {
        const id = el.getAttribute('data-wish');
        const name = el.closest('.product-card')?.querySelector('.product-card__title')?.textContent?.trim() ?? '';
        const cards = [...root.querySelectorAll('.product-card')];
        const index = cards.findIndex((card) => card.getAttribute('data-product-id') === id);
        onToggleWish(id, name, { undo: () => draw() });
        await draw();
        // Keep the keyboard where it was: the heart that took the removed card's place, or the page heading.
        const next = root.querySelectorAll('.product-card')[Math.min(index, root.querySelectorAll('.product-card').length - 1)];
        const heading = /** @type {HTMLElement | null} */ (root.querySelector('h1'));
        heading?.setAttribute('tabindex', '-1');
        /** @type {HTMLElement | null} */ (next?.querySelector('[data-wish]') ?? heading)?.focus();
        announce(`${name} quitado de la lista de deseos.`);
      }));
    },

    destroy() {
      destroyed = true;
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
    },
  };
}
