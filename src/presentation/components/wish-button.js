import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';

/**
 * Heart toggle that saves a product in the wishlist (RF-OP-02). It is a toggle button: the name stays
 * the same and `aria-pressed` tells whether the product is saved.
 * @param {{ id: string, name: string, saved: boolean }} product
 */
export function wishButton({ id, name, saved }) {
  return html`<button type="button" class="wish-button${saved ? ' is-saved' : ''}" data-wish="${id}" aria-pressed="${saved ? 'true' : 'false'}"
    aria-label="Guardar en deseos: ${name}">${icon('heart')}</button>`;
}

/**
 * Brings every heart under `root` in line with the saved ids, without redrawing the page (keeps focus).
 * @param {ParentNode} root
 * @param {Set<string>} ids
 */
export function syncWishButtons(root, ids) {
  for (const button of root.querySelectorAll('[data-wish]')) {
    const saved = ids.has(button.getAttribute('data-wish'));
    button.classList.toggle('is-saved', saved);
    button.setAttribute('aria-pressed', String(saved));
  }
}
